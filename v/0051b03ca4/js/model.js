// A machine is plain data: parts (plates, wheels), joints (pins, welds, motors) and cylinders.
// Units are metres, kilograms, seconds. y points up. Part id 0 means the level itself (anchor bolts).

import { cargoShapes, propShapes } from './shapes.js';
export const MATS = {
  steel: { name: 'Steel', density: 28, friction: 0.7 },
  wood: { name: 'Wood', density: 10, friction: 0.65 },
  rubber: { name: 'Rubber', density: 16, friction: 1.7 },
  magnet: { name: 'Magnet', density: 60, friction: 0.6, own: true }, // own: not a material to pick for a plate
  alu: { name: 'Aluminum', density: 11, friction: 0.7, road: true }, // road: only sold on the Long Haul
};
// The Long Haul: what a pin, a motor or a cylinder end stands before it tears out of a plate of this material, in newtons. Welds always hold.
export const HOLDS = { wood: 300, rubber: 300, steel: 900, alu: 800, magnet: 900 };
export const holds = (d, ends) => Math.min(HOLDS.steel, ...ends.map(e => partOf(d, e.p)).filter(p => p?.k === 'p').map(p => HOLDS[p.m]));
export const LEVERS = ['A', 'B', 'C', 'D'];
export const LIMITS = { corners: 24, parts: 60, wheel: [0.08, 0.9], len: [0.25, 4], magnet: [0.2, 0.8] };
// A cylinder has one size: its closed length. Like a real one, most of the barrel is stroke, so fully out it is 1.9 times as long.
export const STROKE = 0.9, reach = c => c.len * (1 + STROKE);
// A magnet is a plate of a fixed shape: one size, its width. The size decides what it weighs and what it can hold. The face that pulls is the edge between its first two corners.
export const isMagnet = p => p.m === 'magnet', isSteel = p => p.m === 'steel' || p.m === 'magnet', magnetPts = s => [[-s / 2, -s / 4], [s / 2, -s / 4], [s / 2, s / 4], [-s / 2, s / 4]], magnetSize = p => p.pts[1][0] - p.pts[0][0], magnetForce = s => 10000 * s * s;
export const emptyDesign = () => ({ v: 1, next: 1, parts: [], joints: [], cyls: [] });
export const clone = d => JSON.parse(JSON.stringify(d));

export const rot = (a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
export const toWorld = (p, q) => { const r = rot(p.a, q[0], q[1]); return [p.x + r[0], p.y + r[1]]; };
export const toLocal = (p, q) => rot(-p.a, q[0] - p.x, q[1] - p.y);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const partOf = (d, id) => d.parts.find(p => p.id === id);
export const endPos = (d, e) => e.p ? toWorld(partOf(d, e.p), [e.x, e.y]) : [e.x, e.y];
export const jointPos = (d, j) => endPos(d, j.at[0]);
export const worldPts = p => p.pts.map(q => toWorld(p, q));

// ---------- polygon helpers ----------
export const area2 = pts => pts.reduce((s, a, i) => { const b = pts[(i + 1) % pts.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
export const ccw = pts => area2(pts) < 0 ? [...pts].reverse() : pts;
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const segHit = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
export const tangled = p => p.some((a, i) => p.some((c, j) => j > i + 1 && !(i === 0 && j === p.length - 1) && segHit(a, p[(i + 1) % p.length], c, p[(j + 1) % p.length])));
export function inside(pts, [x, y]) { let hit = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit; } return hit; }
export function segDist(p, a, b) { const l = dist(a, b) || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)); return dist(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
export const edgeDist = (pts, q) => Math.min(...pts.map((a, i) => segDist(q, a, pts[(i + 1) % pts.length])));

// Cut any simple outline into convex pieces of at most 8 corners (what the physics engine accepts).
export function convexPieces(outline) {
  let p = ccw(outline).filter((a, i, all) => dist(a, all[(i + 1) % all.length]) > 1e-4);
  const convex = q => q.every((a, i) => cross(a, q[(i + 1) % q.length], q[(i + 2) % q.length]) > -1e-9);
  if (p.length <= 8 && convex(p)) return [p];
  const idx = p.map((_, i) => i), tris = []; let guard = 0;
  while (idx.length > 3 && guard++ < 2000) {
    let best = -1, bestQ = -1;
    for (let k = 0; k < idx.length; k++) {
      const a = p[idx[(k + idx.length - 1) % idx.length]], b = p[idx[k]], c = p[idx[(k + 1) % idx.length]], A = cross(a, b, c); if (A <= 1e-10) continue;
      if (idx.some(i => { const q = p[i]; return q !== a && q !== b && q !== c && cross(a, b, q) >= -1e-12 && cross(b, c, q) >= -1e-12 && cross(c, a, q) >= -1e-12; })) continue;
      const q = A / (dist(a, b) ** 2 + dist(b, c) ** 2 + dist(c, a) ** 2); if (q > bestQ) { bestQ = q; best = k; }
    }
    if (best < 0) { best = idx.findIndex((_, k) => Math.abs(cross(p[idx[(k + idx.length - 1) % idx.length]], p[idx[k]], p[idx[(k + 1) % idx.length]])) <= 1e-10); if (best < 0) break; idx.splice(best, 1); continue; }
    tris.push([idx[(best + idx.length - 1) % idx.length], idx[best], idx[(best + 1) % idx.length]]); idx.splice(best, 1);
  }
  if (idx.length === 3) tris.push([...idx]);
  let polys = tris, merged = true;
  while (merged) { // join neighbours while they stay convex
    merged = false;
    outer: for (let i = 0; i < polys.length; i++) for (let j = i + 1; j < polys.length; j++) {
      const A = polys[i], B = polys[j];
      for (let k = 0; k < A.length; k++) {
        const u = A[k], v = A[(k + 1) % A.length], m = B.findIndex((x, n) => x === v && B[(n + 1) % B.length] === u); if (m < 0) continue;
        const joined = [...A.slice(k + 1), ...A.slice(0, k + 1)].slice(0, A.length); // starts at v, ends at u
        const rest = []; for (let n = 2; n < B.length; n++) rest.push(B[(m + n) % B.length]);
        const q = [...joined, ...rest], pts = q.map(x => p[x]);
        if (q.length <= 8 && convex(pts)) { polys[i] = q; polys.splice(j, 1); merged = true; break outer; }
      }
    }
  }
  return polys.map(q => q.map(i => p[i])).filter(q => area2(q) / 2 > 2e-5);
}

// ---------- measurements ----------
export const partArea = p => p.k === 'w' ? Math.PI * p.r * p.r : Math.abs(area2(p.pts)) / 2;
export const partMass = p => partArea(p) * MATS[p.m].density;
export function centroid(p) { if (p.k === 'w') return [p.x, p.y]; let A = 0, x = 0, y = 0; p.pts.forEach((a, i) => { const b = p.pts[(i + 1) % p.pts.length], c = a[0] * b[1] - b[0] * a[1]; A += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }); return toWorld(p, [x / 3 / A, y / 3 / A]); }
export const designMass = d => d.parts.reduce((s, p) => s + partMass(p), 0);
// Pins and welds are free. Everything else counts as one part.
export const kindOf = p => p.k === 'w' ? 'wheel' : isMagnet(p) ? 'magnet' : 'plate';
export const counts = d => { const c = { plate: 0, wheel: 0, motor: d.joints.filter(j => j.k === 'motor').length, cyl: d.cyls.length, magnet: 0 }; for (const p of d.parts) c[kindOf(p)]++; return c; };
export const partCount = d => d.parts.length + d.joints.filter(j => j.k === 'motor').length + d.cyls.length;
export const contains = (p, q, pad = 0) => p.k === 'w' ? dist([p.x, p.y], q) <= p.r + pad : (() => { const l = toLocal(p, q); return inside(p.pts, l) || (pad > 0 && edgeDist(p.pts, l) <= pad); })();
export const extent = p => p.k === 'w' ? [[p.x - p.r, p.y - p.r], [p.x + p.r, p.y + p.r]] : worldPts(p);

// Welded parts act as one solid body. Returns part id -> group number (0 = fixed to the level).
export function weldGroups(d) {
  const up = new Map([[0, 0], ...d.parts.map(p => [p.id, p.id])]), find = i => { while (up.get(i) !== i) i = up.get(i); return i; };
  for (const j of d.joints) if (j.k === 'weld') for (let i = 1; i < j.at.length; i++) { const a = find(j.at[0].p), b = find(j.at[i].p); if (a !== b) up.set(Math.max(a, b), Math.min(a, b)); }
  return new Map([...up.keys()].map(i => [i, find(i)]));
}

// What a level does not allow. kit: how many of each part (any: total, corners: per plate). rules: auto (no levers), len / force (cylinder limits), speed (motors run at exactly this), no: kinds you may not use, max: most parts in total.
const NAME = { plate: ['plate', 'plates'], wheel: ['wheel', 'wheels'], motor: ['motor', 'motors'], cyl: ['cylinder', 'cylinders'], magnet: ['magnet', 'magnets'] };
export const roomFor = (level, d, kind) => { const c = counts(d), k = level.kit, r = level.rules || {}; if (r.no?.includes(kind)) return `No ${NAME[kind][1]} in this level.`; if (r.max && partCount(d) >= r.max) return `Only ${r.max} parts here.`; if (!k) return null; if (k.any) return partCount(d) >= k.any ? `Only ${k.any} parts here.` : null; const n = k[kind] || 0; return c[kind] < n ? null : n ? `This kit has only ${n} ${NAME[kind][n > 1 ? 1 : 0]}.` : `This kit has no ${NAME[kind][1]}.`; };
export function ruleBreaks(level, d) {
  const c = counts(d), k = level.kit, r = level.rules || {}, out = []; for (const x of r.no || []) if (c[x]) out.push(`No ${NAME[x][1]} in this level.`);
  if (k?.any) { if (partCount(d) > k.any) out.push(`Only ${k.any} parts here.`); } else if (k) for (const x in c) if (c[x] > (k[x] || 0)) out.push(k[x] ? `This kit has only ${k[x]} ${NAME[x][k[x] > 1 ? 1 : 0]}.` : `This kit has no ${NAME[x][1]}.`);
  if (r.max && partCount(d) > r.max) out.push(`Only ${r.max} parts here.`);
  if (k?.corners && d.parts.some(p => p.k === 'p' && p.pts.length > k.corners)) out.push(`A plate can have ${k.corners} corners here.`);
  if (r.auto && (d.cyls.some(q => q.mode === 'live') || d.joints.some(j => j.k === 'motor' && j.mode === 'live') || d.parts.some(p => isMagnet(p) && p.mode === 'live'))) out.push('Everything has to be set to Auto here.');
  if (r.len && d.cyls.some(q => q.len > r.len + 0.001)) out.push(`Cylinders can be ${r.len} m long at most here.`);
  if (r.force && d.cyls.some(q => q.force > r.force)) out.push(`Cylinders push with ${r.force / 1000} kN at most here.`);
  if (r.speed && d.joints.some(j => j.k === 'motor' && j.speed !== r.speed)) out.push(`The motor always runs at ${Math.round(r.speed / 6)} rpm here.`);
  return out;
}

const many = (n, k) => `${n} ${NAME[k][n === 1 ? 0 : 1]}`;
export const kitText = k => k.any ? `any ${k.any} parts` : ['wheel', 'motor', 'cyl', 'magnet', 'plate'].filter(x => k[x]).map(x => many(k[x], x)).join(', ') + (k.corners ? `, up to ${k.corners} corners` : '');
export function kitLeft(k, d) { const c = counts(d); if (k.any) { const n = k.any - partCount(d); return n > 0 ? `${n} of ${k.any} parts left` : `All ${k.any} parts used`; } const left = Object.keys(c).filter(x => (k[x] || 0) > c[x]).map(x => many(k[x] - c[x], x)); return left.length ? `Left: ${left.join(', ')}` : 'Whole kit used'; }
const THING = { crate: 'crate', ball: 'ball', egg: 'egg', bottle: 'bottle', vase: 'vase', stone: 'stone' };
// The special rules of a level in short sentences, for the goal card.
export function ruleText(level) {
  const r = level.rules || {}, c = level.cargo, one = c.length === 1, own = level.tier || level.custom, thing = c.length && c.every(x => x.k === c[0].k) ? THING[c[0].k] : 'object', hold = own && level.hold >= 1 ? level.hold : 0, all = one ? `The whole ${thing}` : c.length ? `Every ${thing}` : 'It', each = own && !level.changed?.each ? [] : c, tough = Math.min(...each.map(x => x.tough || 99)), tilt = Math.min(...each.map(x => x.tilt || 99)), turn = level.win?.find(w => w.k === 'turn');
  return [level.fit && `${all} has to be all the way inside${hold ? ` and stay there for ${hold} second${hold === 1 ? '' : 's'}` : ''}.`, own && level.need && level.need < c.length && `Deliver ${level.need} of the ${c.length}.`, level.changed?.win && (turn ? `Turn it ${turn.deg} degrees.` : 'The line is lower than before.'), !level.fit && hold && `It has to stay that way for ${hold} second${hold === 1 ? '' : 's'}.`,
    level.kit && `Your kit: ${kitText(level.kit)}.`, r.max && `At most ${r.max} part${r.max === 1 ? '' : 's'}.`, r.no && `No ${r.no.map(x => NAME[x][1]).join(' or ')} here.`, r.auto && 'Everything runs on Auto: no levers.', r.len && `Cylinders are ${r.len} m long at most.`, r.force && `Cylinders push with ${r.force / 1000} kN at most.`, r.speed && `The motor always runs at ${Math.round(r.speed / 6)} rpm.`,
    own && tough < 99 && `Fragile: a bump like a ${Math.round(tough * tough / 2 / (level.gravity ?? 9.8) * 20) * 5} cm drop breaks it.`, own && tilt < 99 && `It may lean ${tilt} degrees at most.`, level.limit && `Time limit: ${level.limit} seconds.`].filter(Boolean).join(' ');
}
// Which kinds of part can be used at all, and the settings a fresh one starts with.
export const allows = (level, kind) => !level.rules?.no?.includes(kind) && (!level.kit || !!level.kit.any || !!level.kit[kind]);
export const freshMotor = level => ({ ...DEFAULT_MOTOR, ...(level.road ? { torque: 9.54930 } : {}), ...(level.rules?.auto ? { mode: 'auto' } : {}), ...(level.rules?.speed ? { speed: level.rules.speed } : {}) });
export const freshCyl = level => ({ ...(level.road ? { force: 2000 } : {}), ...(level.rules?.auto ? { mode: 'auto' } : {}), ...(level.rules?.force ? { force: Math.min(DEFAULT_CYL.force, level.rules.force) } : {}) });
export const freshMagnet = level => ({ ...DEFAULT_MAGNET, ...(level.rules?.auto ? { mode: 'auto' } : {}) });
// What a motor, cylinder or magnet can pass on to another of its kind. Whatever depends on where it sits (length, side, layer) stays its own. A magnet's power is its size.
const SETTINGS = { motor: ['mode', 'lever', 'speed', 'torque', 'stop', 'dir'], cyl: ['mode', 'lever', 'out', 'in', 'force', 'dir'], magnet: ['mode', 'lever', 'dir', 'on'] };
export const settingsOf = (kind, x) => ({ ...Object.fromEntries(SETTINGS[kind].filter(f => x[f] != null).map(f => [f, x[f]])), ...(kind === 'magnet' ? { size: +magnetSize(x).toFixed(3) } : {}) });
export function giveSettings(level, kind, x, s) { // within the rules of the level it is in
  const r = level.rules || {}; for (const f of SETTINGS[kind]) if (s[f] == null) delete x[f]; else x[f] = s[f]; if (kind === 'magnet' && Math.abs(magnetSize(x) - s.size) > 0.001) x.pts = magnetPts(s.size);
  if (r.auto) x.mode = 'auto'; if (kind === 'cyl' && r.force) x.force = Math.min(x.force, r.force); if (kind === 'motor' && r.speed) x.speed = r.speed; return x;
}
export const maxLen = level => Math.min(LIMITS.len[1], level.rules?.len ?? 99);

// How deep two convex outlines, or a disc and an outline, reach into each other.
const sat = (A, B) => { let m = 1e9; for (const [P, Q] of [[A, B], [B, A]]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = dist(a, b), n = [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; m = Math.min(m, -Math.min(...Q.map(q => (q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1]))); } return m; };
const circ = (c, r, P) => inside(P, c) ? 1 : r - edgeDist(P, c);
// Pairs of parts on the same layer that overlap without being joined. They would shove each other apart on Play.
export function overlaps(d) {
  const grp = weldGroups(d), joined = new Set(), key = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`, out = [];
  for (const j of d.joints) for (const a of j.at) for (const b of j.at) joined.add(key(grp.get(a.p), grp.get(b.p)));
  const hull = d.parts.map(p => p.k === 'w' ? null : convexPieces(p.pts).map(c => c.map(q => toWorld(p, q))));
  for (let i = 0; i < d.parts.length; i++) for (let j = i + 1; j < d.parts.length; j++) {
    const a = d.parts[i], b = d.parts[j]; if (a.l !== b.l) continue; const ga = grp.get(a.id), gb = grp.get(b.id); if (ga === gb || joined.has(key(ga, gb))) continue;
    const deep = a.k === 'w' && b.k === 'w' ? a.r + b.r - dist([a.x, a.y], [b.x, b.y]) : a.k === 'w' ? Math.max(...hull[j].map(P => circ([a.x, a.y], a.r, P))) : b.k === 'w' ? Math.max(...hull[i].map(P => circ([b.x, b.y], b.r, P))) : Math.max(...hull[i].flatMap(P => hull[j].map(Q => sat(P, Q))));
    if (deep > 0.02) out.push([a.id, b.id]);
  }
  return out;
}
// Parts on the same layer stop each other, also when they are pinned together. A pin leaves only one way to move, turning, so this comes down to how far
// each pinned pair can turn before something new touches. Two plates always overlap around the pin that holds them: that spot, and what overlaps from the start, does not count.
// A wheel passes the plate it is pinned to, or no crank would work. Returns { j, m, n, lo, hi }: ends m and n of joint j, and the angles (n against m) where they meet.
const cutOut = (P, Q) => { let out = P; for (let i = 0; i < Q.length && out.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], s = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), n = []; for (let k = 0; k < out.length; k++) { const u = out[k], v = out[(k + 1) % out.length], su = s(u), sv = s(v); if (su >= 0) n.push(u); if ((su >= 0) !== (sv >= 0)) { const t = su / (su - sv); n.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } } out = n; } return out.length > 2 ? out : null; };
export function pinStops(d) {
  const grp = weldGroups(d), of = new Map(), hull = new Map(), count = new Map(), pairs = [], out = []; for (const p of d.parts) { const g = grp.get(p.id); if (!of.has(g)) of.set(g, []); of.get(g).push(p); }
  const hulls = p => { if (!hull.has(p.id)) hull.set(p.id, p.k === 'w' ? [Array.from({ length: 24 }, (_, i) => [p.x + p.r * Math.cos(i * Math.PI / 12), p.y + p.r * Math.sin(i * Math.PI / 12)])] : convexPieces(p.pts).map(c => c.map(q => toWorld(p, q)))); return hull.get(p.id); };
  for (const j of d.joints) if (j.k !== 'weld') for (let m = 0; m < j.at.length; m++) for (let n = m + 1; n < j.at.length; n++) { const A = grp.get(j.at[m].p), C = grp.get(j.at[n].p); if (A === C) continue; const key = Math.min(A, C) + ':' + Math.max(A, C); count.set(key, (count.get(key) || 0) + 1); pairs.push({ j, m, n, A, C, key }); }
  for (const { j, m, n, A, C, key } of pairs) {
    if (count.get(key) > 1) continue; const q = endPos(d, j.at[m]), near = P => inside(P, q) ? 0 : edgeDist(P, q), far = P => Math.max(...P.map(a => dist(a, q))), list = []; // held by two pins it cannot turn at all
    for (const a of of.get(A) || []) for (const b of of.get(C) || []) {
      if (a.l !== b.l || [a, b].some(p => p.k === 'w' && dist([p.x, p.y], q) < 0.001)) continue; let reach = 0; const both = []; // reach: how far from the pin they overlap at the start
      for (const P of hulls(a)) for (const Q of hulls(b)) { const I = cutOut(P, Q); if (I && area2(I) > 2e-4) reach = Math.max(reach, far(I)); both.push([P, Q]); }
      if (reach && (a.k === 'w' || b.k === 'w')) continue; const free = reach && Math.max(2.5 * reach, reach + 0.2); for (const [P, Q] of both) if (far(P) > Math.max(free, near(Q)) && far(Q) > Math.max(free, near(P))) list.push([P, Q, free]);
    }
    if (!list.length) continue; const meets = deg => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return list.some(([P, Q, free]) => { const I = cutOut(P, Q.map(([x, y]) => [q[0] + (x - q[0]) * c - (y - q[1]) * s, q[1] + (x - q[0]) * s + (y - q[1]) * c])); return I && area2(I) > 8e-4 && far(I) > free; }); };
    let hi = 1, lo = -1; while (hi <= 360 && !meets(hi)) hi++; if (hi > 360) continue; while (lo > hi - 360 && !meets(lo)) lo--; out.push({ j, m, n, lo: lo + 1, hi: hi - 1 });
  }
  return out;
}
// Parts that start inside the ground, the cargo or anything else the level contains.
const solidOf = new WeakMap(), levelShapes = L => { if (!solidOf.has(L)) { const put = (o, list) => list.flatMap(q => q.behind ? [] : q.r ? [{ r: q.r, c: [o.x, o.y] }] : convexPieces(q.pts).map(c => ({ P: c.map(z => toWorld(o, z)) }))), z = { x: 0, y: 0, a: 0 }; solidOf.set(L, [...(L.check || L.solids || []).flatMap(q => put(z, [q])), ...(L.movers || []).flatMap(m => put({ x: m.at?.[0] || 0, y: m.at?.[1] || 0, a: 0 }, [m])), ...L.cargo.flatMap(c => put({ a: 0, ...c }, cargoShapes(c))), ...(L.props || []).filter(q => !q.t && !q.rope).flatMap(q => put({ a: 0, ...q }, propShapes(q)))]); } return solidOf.get(L); };
export const intoLevel = (d, L) => d.parts.filter(p => { const box = extent(p), lo = [0, 1].map(k => Math.min(...box.map(q => q[k]))), hi = [0, 1].map(k => Math.max(...box.map(q => q[k]))), mine = p.k === 'w' ? null : convexPieces(p.pts).map(c => c.map(q => toWorld(p, q)));
  return levelShapes(L).some(s => { if (s.r ? s.c[0] + s.r < lo[0] || s.c[0] - s.r > hi[0] || s.c[1] + s.r < lo[1] || s.c[1] - s.r > hi[1] : [0, 1].some(k => s.P.every(q => q[k] < lo[k]) || s.P.every(q => q[k] > hi[k]))) return false; const deep = s.r ? (mine ? Math.max(...mine.map(P => circ(s.c, s.r, P))) : s.r + p.r - dist(s.c, [p.x, p.y])) : mine ? Math.max(...mine.map(P => sat(P, s.P))) : circ([p.x, p.y], p.r, s.P); return deep > 0.03; }); }).map(p => p.id);
export const zonesOf = l => l.zone ? [l.zone, ...(l.zone2 ? [l.zone2] : [])] : null;
export const outsideZone = (d, zones) => !zones ? [] : d.parts.filter(p => !(Array.isArray(zones[0]) ? zones : [zones]).some(z => extent(p).every(([x, y]) => x > z[0] - 0.005 && y > z[1] - 0.005 && x < z[0] + z[2] + 0.005 && y < z[1] + z[3] + 0.005))).map(p => p.id);

// Remove a part and everything that hung on it.
export function removePart(d, id) {
  d.parts = d.parts.filter(p => p.id !== id);
  d.joints = d.joints.map(j => ({ ...j, at: j.at.filter(e => e.p !== id) })).filter(j => j.at.length > 1);
  d.cyls = d.cyls.filter(c => c.a.p !== id && c.b.p !== id);
}
// Drop joints whose hole is no longer inside the part (after reshaping). Returns how many fell off.
export function dropLoose(d) {
  const ok = e => !e.p || (p => p && (p.k === 'w' || inside(p.pts, [e.x, e.y]) || edgeDist(p.pts, [e.x, e.y]) < 0.02))(partOf(d, e.p)), n = d.joints.length + d.cyls.length;
  d.joints = d.joints.map(j => ({ ...j, at: j.at.filter(ok) })).filter(j => j.at.length > 1); d.cyls = d.cyls.filter(c => ok(c.a) && ok(c.b));
  return n - d.joints.length - d.cyls.length;
}
export const cylLen = (d, c) => dist(endPos(d, c.a), endPos(d, c.b));
export const joined = (d, a, b) => d.joints.some(j => j.at.some(e => e.p === a) && j.at.some(e => e.p === b));

// Check data that came from outside (a shared link or old storage) before using it.
export function validDesign(d) {
  const num = (...n) => n.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e6);
  const drive = x => ['auto', 'live'].includes(x.mode) && [0, 1, 2, 3].includes(x.lever) && [1, -1].includes(x.dir);
  try {
    if (d.v !== 1 || d.parts.length > LIMITS.parts || d.joints.length > 200 || d.cyls.length > 40) return false;
    const ids = new Set([0]);
    for (const p of d.parts) { if (!num(p.id, p.x, p.y, p.a, p.l) || p.id < 1 || ids.has(p.id) || ![0, 1, 2].includes(p.l) || !MATS[p.m]) return false; ids.add(p.id);
      if (p.k === 'w') { if (!num(p.r) || p.r < 0.05 || p.r > 1) return false; } else if (p.k !== 'p' || p.pts.length < 3 || p.pts.length > LIMITS.corners || !p.pts.every(q => q.length === 2 && num(...q)) || tangled(p.pts) || Math.abs(area2(p.pts)) < 1e-3) return false;
      if (isMagnet(p)) { if (p.k !== 'p' || p.pts.length !== 4 || !drive(p)) return false; const s = magnetSize(p); if (!(s > LIMITS.magnet[0] - 0.002 && s < LIMITS.magnet[1] + 0.002) || magnetPts(s).some((q, i) => dist(q, p.pts[i]) > 0.002)) return false; } }
    const end = e => ids.has(e.p) && num(e.x, e.y);
    for (const j of d.joints) if (!['pin', 'weld', 'motor'].includes(j.k) || j.at.length < 2 || !j.at.every(end) || (j.k === 'motor' && !(num(j.speed, j.torque) && drive(j)))) return false;
    for (const c of d.cyls) if (!end(c.a) || !end(c.b) || !num(c.len, c.out, c.in, c.force) || c.len < 0.1 || c.len > 10 || !drive(c)) return false;
    d.next = Math.max(d.next | 0, 1 + Math.max(...ids, ...d.joints.map(j => j.id | 0), ...d.cyls.map(c => c.id | 0))); return true;
  } catch { return false; }
}

// A cylinder is never longer than the gap it sits in, and never so short that it could not reach across. A millimeter of slack: links and files round their numbers.
export const fitCyls = d => { for (const c of d.cyls) { const L = cylLen(d, c); if (L < c.len - 1e-3) c.len = Math.max(0.1, L); else if (L > reach(c) + 1e-3) c.len = L / (1 + STROKE); } };

// Read a design from a link or from storage: brings older ones up to date, returns null if it is not usable.
export function readDesign(raw) {
  try {
    const d = clone(raw); for (const c of d.cyls) if (c.len == null) { c.len = c.min; delete c.min; delete c.max; } // older saves have cylinders with separate shortest and longest lengths
    if (!validDesign(d)) return null; fitCyls(d); return d;
  } catch { return null; }
}

// ---------- building blocks shared by the editor and the reference solutions ----------
export const DEFAULT_MOTOR = { speed: 240, torque: 250, stop: 'brake', dir: 1, lever: 0, mode: 'live' };
export const DEFAULT_MAGNET = { mode: 'live', lever: 2, dir: 1 }; // on: 1 = switched on from the start
export const DEFAULT_CYL = { out: 0.4, in: 0.4, force: 8000, dir: 1, lever: 1, mode: 'live', l: 1 };
export function addPlate(d, pts, o = {}) { // world outline in, stored around its own middle
  const q = ccw(pts), x = q.reduce((s, p) => s + p[0], 0) / q.length, y = q.reduce((s, p) => s + p[1], 0) / q.length;
  const p = { id: d.next++, k: 'p', pts: q.map(a => [a[0] - x, a[1] - y]), x, y, a: 0, m: 'steel', l: 1, ...o }; d.parts.push(p); return p;
}
export function addWheel(d, x, y, r, o = {}) { const p = { id: d.next++, k: 'w', r, x, y, a: 0, m: 'rubber', l: 1, ...o }; d.parts.push(p); return p; }
export function addMagnet(d, x, y, s, o = {}) { const p = { id: d.next++, k: 'p', pts: magnetPts(s), x, y, a: 0, m: 'magnet', l: 1, ...DEFAULT_MAGNET, ...o }; d.parts.push(p); return p; } // a: 0 looks down
export const endAt = (d, part, q) => { if (!part) return { p: 0, x: q[0], y: q[1] }; const l = toLocal(part, q); return { p: part.id, x: l[0], y: l[1] }; };
export function addJoint(d, k, q, parts, o = {}) { const j = { id: d.next++, k, at: parts.map(p => endAt(d, p, q)), ...(k === 'motor' ? DEFAULT_MOTOR : {}), ...o }; d.joints.push(j); return j; }
export function addCyl(d, a, pa, b, pb, o = {}) {
  const c = { id: d.next++, ...DEFAULT_CYL, a: endAt(d, pa, a), b: endAt(d, pb, b), len: Math.min(LIMITS.len[1], Math.max(LIMITS.len[0], dist(a, b))), ...o }; // drawn closed, so the whole stroke is there to push with
  d.cyls.push(c); return c;
}

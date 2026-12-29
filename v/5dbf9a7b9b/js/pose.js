// Posing: move a machine by hand while its pins stay together and its cylinders stay within their stroke.
// Position-based solver, no gravity, no collisions.
import { reach, weldGroups, partMass, partArea, centroid, partOf, toLocal, toWorld, rot } from './model.js';

function bodies(d) {
  const grp = weldGroups(d), map = new Map();
  for (const p of d.parts) { const g = grp.get(p.id); if (!map.has(g)) map.set(g, { g, parts: [], m: 0, x: 0, y: 0, I: 0, a: 0, hold: g === 0 }); const b = map.get(g), m = partMass(p), c = centroid(p); b.parts.push(p); b.m += m; b.x += c[0] * m; b.y += c[1] * m; if (p.hold) b.hold = true; }
  for (const b of map.values()) { b.x /= b.m; b.y /= b.m; b.x0 = b.x; b.y0 = b.y; for (const p of b.parts) { const c = centroid(p), m = partMass(p); b.I += m * ((c[0] - b.x) ** 2 + (c[1] - b.y) ** 2 + partArea(p) / 5); } }
  return { grp, map };
}
export function component(d, id) { // every part connected to this one, and whether it is bolted to the level
  const seen = new Set([id]), todo = [id]; let bolted = false;
  const links = [...d.joints.map(j => j.at.map(e => e.p)), ...d.cyls.map(c => [c.a.p, c.b.p])];
  while (todo.length) { const i = todo.pop(); for (const l of links) if (l.includes(i)) for (const k of l) { if (k === 0) bolted = true; else if (!seen.has(k)) { seen.add(k); todo.push(k); } } }
  return { ids: seen, bolted };
}

// Drag the point `local` of part `id` towards `target`. Call again as the finger moves.
export function drag(d, id, local, target) {
  const { ids, bolted } = component(d, id), { grp, map } = bodies(d), mine = map.get(grp.get(id));
  if (mine.hold) return mine.g === 0 ? 'bolted' : 'held'; // a held part never moves, not even when it is the one being dragged
  const comp = [...map.values()].filter(b => b.parts.some(p => ids.has(p.id)));
  const held = comp.some(b => b.hold), base = comp.reduce((a, b) => b.m > a.m ? b : a);
  if (!bolted && (comp.length === 1 || (!held && mine === base))) { // dragging the base carries the whole machine
    const at = toWorld(partOf(d, id), local), dx = target[0] - at[0], dy = target[1] - at[1]; for (const p of d.parts) if (ids.has(p.id)) { p.x += dx; p.y += dy; } return 'moved';
  }
  for (const b of comp) b.w = b.hold || (!bolted && !held && b === base) ? 0 : 1 / b.m, b.wi = b.w ? 1 / b.I : 0;
  relax(d, grp, map, ids, { b: mine, at: toWorld(partOf(d, id), local), target }); return 'posed';
}
// Pull every joint exactly together again, moving things as little as possible.
export function settle(d) { const { grp, map } = bodies(d); if (!map.size) return; for (const b of map.values()) { b.w = b.hold ? 0 : 1 / b.m; b.wi = b.w ? 1 / b.I : 0; } relax(d, grp, map, null, null); }

// Set one cylinder to a length and let the machine follow. The heaviest part of it stays where it is.
export function stretch(d, id, len) {
  const c = d.cyls.find(x => x.id === id), { ids, bolted } = component(d, c.a.p || c.b.p), { grp, map } = bodies(d), comp = [...map.values()].filter(b => b.parts.some(p => ids.has(p.id)));
  const free = !bolted && !comp.some(b => b.hold), base = comp.reduce((a, b) => b.m > a.m ? b : a); for (const b of comp) { b.w = b.hold || (free && b === base) ? 0 : 1 / b.m; b.wi = b.w ? 1 / b.I : 0; }
  relax(d, grp, map, ids, null, { [id]: len });
}

function relax(d, grp, map, ids, pull, set = {}) {
  const pts = [], local = (b, q) => ({ b, lx: q[0] - b.x0, ly: q[1] - b.y0 }), world = e => { if (!e.b) return [e.x, e.y]; const r = rot(e.b.a, e.lx, e.ly); return [e.b.x + r[0], e.b.y + r[1]]; };
  const end = e => e.p ? local(map.get(grp.get(e.p)), toWorld(partOf(d, e.p), [e.x, e.y])) : { x: e.x, y: e.y };
  const use = es => !ids || es.some(e => ids.has(e.p));
  for (const j of d.joints) if (j.k !== 'weld' && use(j.at)) { const es = j.at.map(end); for (let i = 1; i < es.length; i++) if (es[0].b !== es[i].b) pts.push([es[0], es[i], 0, 0]); }
  const rods = d.cyls.filter(c => use([c.a, c.b])).map(c => [end(c.a), end(c.b), set[c.id] ?? c.len, set[c.id] ?? reach(c)]);
  const push = (e, n, k, at) => { if (!e.b?.w) return; const rx = at[0] - e.b.x, ry = at[1] - e.b.y; e.b.x += n[0] * k * e.b.w; e.b.y += n[1] * k * e.b.w; e.b.a += Math.max(-0.25, Math.min(0.25, (rx * n[1] - ry * n[0]) * k * e.b.wi)); };
  const mob = (e, n, at) => { if (!e.b?.w) return 0; const c = (at[0] - e.b.x) * n[1] - (at[1] - e.b.y) * n[0]; return e.b.w + c * c * e.b.wi; };
  const fix = ([A, B, lo, hi], stiff) => {
    const p = world(A), q = world(B), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); let err = L < lo ? L - lo : L > hi ? L - hi : 0; if (Math.abs(err) < 1e-7) return 0;
    const n = L > 1e-9 ? [dx / L, dy / L] : [1, 0], w = mob(A, n, p) + mob(B, n, q); if (!w) return Math.abs(err); const k = err * stiff / w; push(A, n, k, p); push(B, n, -k, q); return Math.abs(err);
  };
  const grab = pull && [local(pull.b, pull.at), { x: pull.target[0], y: pull.target[1] }, 0, 0];
  const run = (n, withPull) => { for (let i = 0; i < n; i++) { let e = 0; if (withPull) fix(grab, 0.35); for (const c of pts) e = Math.max(e, fix(c, 1)); for (const c of rods) e = Math.max(e, fix(c, 1)); if (!withPull && e < 1e-6) return; } };
  if (grab) run(40, true); run(400, false);
  for (const b of map.values()) for (const p of b.parts) { const r = rot(b.a, p.x - b.x0, p.y - b.y0); p.x = b.x + r[0]; p.y = b.y + r[1]; p.a += b.a; }
}
export const grabPoint = (p, q) => toLocal(p, q);

// Building blocks for the machines that prove each level can be beaten.
import * as M from '../game/js/model.js'; import { createSim, HZ } from '../game/js/sim.js';
export const R = Math.PI / 180, rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], pol = (r, deg) => [r * Math.cos(deg * R), r * Math.sin(deg * R)], turn = (q, deg) => M.rot(deg * R, q[0], q[1]), ang = v => Math.atan2(v[1], v[0]) / R;
export const beam = (a, b, w, e = w / 2) => { const L = M.dist(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1] * w / 2, u[0] * w / 2], p = [a[0] - u[0] * e, a[1] - u[1] * e], q = [b[0] + u[0] * e, b[1] + u[1] * e]; return [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]; };
export const frame = (o, deg) => pts => pts.map(q => add(o, turn(q, deg))); // outline given in a tilted, shifted frame
export const disc = (x, y, r, n = 16, a0 = 0) => Array.from({ length: n }, (_, i) => add([x, y], pol(r, a0 + i * 360 / n)));
export function hull(pts) { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = q => { const h = []; for (const c of q) { while (h.length > 1 && x(h.at(-2), h.at(-1), c) <= 1e-9) h.pop(); h.push(c); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())]; }
const pad = (q, r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [q[0] + a * r, q[1] + b * r]);
const ears = (pts, r = 0.06) => hull(pts.flatMap(q => pad(q, r))); // plate that covers a set of pin holes

export function kit() {
  const d = M.emptyDesign();
  return { d, plate: (pts, o) => M.addPlate(d, pts, o), pin: (q, ...ps) => M.addJoint(d, 'pin', q, ps), weld: (q, ...ps) => M.addJoint(d, 'weld', q, ps), motor: (q, a, b, o) => M.addJoint(d, 'motor', q, [a, b], { mode: 'live', ...o }), cyl: (a, pa, b, pb, o) => M.addCyl(d, a, pa, b, pb, o), magnet: (x, y, s, o) => M.addMagnet(d, x, y, s, { lever: 3, ...o }), // x, y: its middle; a: 0 looks down, pi/2 looks right
    cart: (pts, wheels, o = {}) => { const { floor = 0, m, l = 1, wl = l, ...motor } = o, p = M.addPlate(d, pts, { l, ...(m ? { m } : {}) }); for (const [x, r] of wheels) { const w = M.addWheel(d, x, floor + r, r, { l: wl }); M.addJoint(d, 'motor', [x, floor + r], [p, w], { mode: 'live', lever: 0, speed: 200, torque: 400, ...motor }); } return p; },
    wheel: (on, x, y, r, o) => { const w = M.addWheel(d, x, y, r, o?.l != null ? { l: o.l } : {}); const { l, ...m } = o || {}; M.addJoint(d, o ? 'motor' : 'pin', [x, y], [on, w], o ? { mode: 'live', ...m } : {}); return w; } };
}
// ---------- driving ---------- a solution's run() is a generator; it moves the levers 20 times a second, like a careful player
export const TICK = 6;
export function solve(B, level, sol, { max = 120, watch } = {}) {
  const s = createSim(B, level, sol.d), c = control(s, sol.d), g = sol.run ? sol.run(c) : null, track = []; let last = '', n = 0, done = !g;
  while (!s.won && !s.lost && s.t < max) {
    if (n % TICK === 0) { s.levers.fill(0); if (!done) { done = g.next().done; } for (let i = 0; i < 4; i++) s.levers[i] = Math.round(Math.max(-1, Math.min(1, s.levers[i])) * 50) / 50; const k = s.levers.map(v => Math.round(v * 50)).join(); if (k !== last) { track.push(`${n / TICK}:${k}`); last = k; } }
    if (watch) watch(s, n, c); s.step(); n++;
  }
  const r = { won: s.won, lost: s.lost, why: s.why, slid: s.slid, t: s.t, track: track.join(';'), note: c.note, ended: done }; s.destroy(); return r;
}
export function control(s, d) {
  const c = { s, d, note: '', now: () => s.t, x: p => s.part(p.id).x, y: p => s.part(p.id).y,
    *wait(t) { const e = s.t + t; while (s.t < e) yield; },
    *until(f, t = 20) { const e = s.t + t; while (!f(s)) { if (s.t > e) { c.note += ' [timed out]'; return; } yield; } },
    *hold(l, v, t) { const e = s.t + t; while (s.t < e) { s.levers[l] = v; yield; } },
    *drive(p, x, { l = 0, max = 1, k = 2.5, tol = 0.03, t = 25, sign = 1 } = {}) { const e = s.t + t; for (;;) { const er = x - s.part(p.id).x; if (Math.abs(er) < tol) return; if (s.t > e) { c.note += ` [drive to ${x} stopped at ${s.part(p.id).x.toFixed(2)}]`; return; } s.levers[l] = sign * Math.sign(er) * Math.min(max, Math.max(0.06, Math.abs(er) * k)); yield; } },
    *len(want, { rate = 1, t = 20, tol = 0.012, keep } = {}) { const e = s.t + t; for (;;) { let busy = false; const es = Object.entries(want).map(([id, L]) => [d.cyls.find(q => q.id === +id), L - s.len(+id)]), top = Math.max(...es.map(q => Math.abs(q[1]))); for (const [q, er] of es) if (Math.abs(er) > tol) { busy = true; s.levers[q.lever] = q.dir * Math.sign(er) * Math.max(0.04, Math.min(rate, Math.abs(er) / Math.max(top, 0.08) * rate, Math.abs(er) * 8)); } keep?.(); if (!busy) return; if (s.t > e) { c.note += ` [cylinders stuck ${es.map(q => q[1].toFixed(2))}]`; return; } yield; } },
    *both(...gs) { let live = gs; while (live.length) { live = live.filter(g => !g.next().done); if (live.length) yield; } },
  }; return c;
}
// ---------- cylinder mounting ---------- find two mounting points that work over every pose of the path
export function mount(As, Bs, poses, { min = 0.25, arm = 0.12, big = 3, most = 4 } = {}) { // As, Bs: candidate points in each link's own frame; poses: [toWorldA, toWorldB, pivotWorld]
  let best = null; for (const a of As) for (const b of Bs) {
    let lo = 1e9, hi = 0, m = 1e9; for (const [fa, fb, p] of poses) { const u = fa(a), v = fb(b), L = M.dist(u, v); lo = Math.min(lo, L); hi = Math.max(hi, L); m = Math.min(m, Math.abs((v[0] - u[0]) * (u[1] - p[1]) - (v[1] - u[1]) * (u[0] - p[0])) / (L || 1e-6)); if (m < arm) break; }
    if (m < arm || lo < min || hi > lo * 1.86 || hi > big || lo > most) continue; const q = m - Math.abs(hi) * 0.03; if (!best || q > best.q) best = { q, a, b, len: Math.max(min, lo * 0.985), m, lo, hi };
  } return best;
}
// A crane / loader / forklift: chassis on wheels (or bolts), two links and a tool, one cylinder per joint.
// path: list of { x: chassis position, w: [wrist x, wrist y] in the level, a: tool angle } used both to size the cylinders and to drive.
export function crane(o) {
  const k = o.k || kit(), { x, L1, L2, piv, start, path, up = 1, m1 = 'wood', m2 = 'wood', mt = 'steel', w1 = 0.13, w2 = 0.12, layers = [2, 0, 0], live = {}, force = 20000 } = o, P1 = [x + piv[0], piv[1]];
  const ik = (dx, dy) => { const D = Math.hypot(dx, dy); if (D > L1 + L2 - 0.005 || D < Math.abs(L1 - L2) + 0.005) throw new Error(`arm cannot reach ${dx.toFixed(2)},${dy.toFixed(2)} (${D.toFixed(2)} of ${(L1 + L2).toFixed(2)})`); const e = ang([dx, dy]), A = Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)) / R * up, t1 = e + A, tip = pol(L1, t1); return [t1, ang([dx - tip[0], dy - tip[1]])]; };
  if (start.t) start.w = add(P1, add(pol(L1, start.t[0]), pol(L2, start.t[1]))); let at = x; for (const q of [start, ...path]) { q.at = at = q.x ?? at; q.a ??= 0; } // the chassis stays where it was unless a step says otherwise
  const rel = q => [q.w[0] - (q.at - x) - P1[0], q.w[1] - P1[1]], stops = [start, ...path.filter(q => q.w)], poses = [];
  let prev = null; for (const q of stops) { const r = rel(q); if (prev) for (let i = 1; i < 12; i++) { const t = i / 12, dx = prev.r[0] + (r[0] - prev.r[0]) * t, dy = prev.r[1] + (r[1] - prev.r[1]) * t; poses.push([...ik(dx, dy), prev.a + (q.a - prev.a) * t]); } poses.push([...ik(...r), q.a]); prev = { r, a: q.a }; }
  const fk = ([t1, t2, a]) => { const e = add(P1, pol(L1, t1)), w = add(e, pol(L2, t2)); return [q => q, q => add(P1, turn(q, t1)), q => add(e, turn(q, t2)), q => add(w, turn(q, a)), P1, e, w]; }, F = poses.map(fk), S = F[0];
  const ch = o.chassis ? o.chassis(k, P1) : (() => { const { w, h, y, r, axles, mat = 'steel', top = [] } = o.body, c = k.plate(hull([...rect(x, y, w, h), ...pad(P1, 0.09), ...top]), { m: mat }); for (const ax of axles) k.wheel(c, x + ax, r, r, { lever: 0, speed: 160, torque: 400, ...live }); return c; })();
  const grid = (xs, ys) => xs.flatMap(a => ys.map(b => [a, b])), span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const box = o.mountBox || [x + 0.1, x + (o.body?.w ?? 1) - 0.1, (o.body?.y ?? 0) + 0.06, piv[1] + 0.05];
  const c1 = mount(grid(span(box[0], box[1], 14), span(box[2], box[3], 6)), grid(span(0.25, L1 * 0.8, 9), o.off1 || [-0.25, -0.12, 0, 0.12, 0.25]), F.map(f => [f[0], f[1], f[4]]), { arm: o.arm1 ?? 0.16 }); if (!c1) throw new Error('no place for the boom cylinder ' + range(poses.map(p => p[0])));
  const c2 = mount(grid(span(L1 * 0.15, L1 * 0.9, 9), o.off1 || [-0.3, -0.15, 0, 0.15, 0.3]), grid([...span(-(o.back ?? 0.5), -0.12, 4), ...span(0.12, L2 * 0.8, 6)], o.off2 || [-0.25, -0.1, 0, 0.1, 0.25]), F.map(f => [f[1], f[2], f[5]]), { arm: o.arm2 ?? 0.1 }); if (!c2) throw new Error('no place for the stick cylinder ' + range(poses.map(p => p[1] - p[0])));
  const tp = o.toolPins || grid([-0.3, -0.15, 0, 0.15, 0.3], [0.1, 0.2, 0.3, 0.4, 0.5]), c3 = o.hang || o.bare ? { a: [L2, 0], b: [0, 0] } : mount(grid(span(0, L2 * 0.9, 9), [-0.25, -0.12, 0, 0.12, 0.25]), tp, F.map(f => [f[2], f[3], f[6]]), { arm: o.arm3 ?? 0.08 }); if (!c3) throw new Error('no place for the tool cylinder ' + range(poses.map(p => p[2] - p[1])));
  const boom = k.plate(ears([[0, 0], [L1, 0], c1.b, c2.a], w1 / 2).map(S[1]), { l: layers[0], m: m1 }), stick = k.plate(ears([[0, 0], [L2, 0], c2.b, c3.a], w2 / 2).map(S[2]), { l: layers[1], m: m2 }), tool = o.bare ? null : k.plate((o.toolShape ? o.toolShape(c3.b) : hull([...pad([0, 0], 0.07), ...pad(c3.b, 0.06)])).map(S[3]), { l: layers[2], m: mt });
  k.pin(P1, ch, boom); k.pin(S[5], boom, stick); if (tool) k.pin(S[6], stick, tool); const sp = { mode: 'live', out: 0.6, in: 0.6, force };
  const cy = [k.cyl(S[0](c1.a), ch, S[1](c1.b), boom, { ...sp, len: c1.len, lever: 1, l: 1 }), k.cyl(S[1](c2.a), boom, S[2](c2.b), stick, { ...sp, len: c2.len, lever: 2, l: 2 }), ...(o.hang || o.bare ? [] : [k.cyl(S[2](c3.a), stick, S[3](c3.b), tool, { ...sp, len: c3.len, lever: 3, l: 0 })])];
  const lens = p => { const f = fk(p); return [M.dist(f[0](c1.a), f[1](c1.b)), M.dist(f[1](c2.a), f[2](c2.b)), M.dist(f[2](c3.a), f[3](c3.b))]; }; let cur = { r: rel(start), a: start.a };
  const move = function* (c, q, { v = 0.5, va = 60 } = {}) { const r = rel(q), from = cur, D = Math.max(M.dist(from.r, r) / v, Math.abs(q.a - from.a) / va, 0.05), t0 = c.s.t; for (;;) { const t = Math.min(1, (c.s.t - t0 + 0.05) / D), want = lens([...ik(from.r[0] + (r[0] - from.r[0]) * t, from.r[1] + (r[1] - from.r[1]) * t), from.a + (q.a - from.a) * t]); let worst = 0; cy.forEach((y, i) => { const er = want[i] - c.s.len(y.id); worst = Math.max(worst, Math.abs(er)); c.s.levers[y.lever] = Math.abs(er) < 0.004 ? 0 : er / 0.12 / 0.6; }); if (t === 1 && (worst < 0.012 || c.s.t > t0 + D + 1.5)) break; yield; } cur = { r, a: q.a }; };
  const goto = function* (c, q, opt) { if (q.x != null && Math.abs(q.x - c.x(ch) + (ch.x - x)) > 0.03) yield* c.drive(ch, q.x + ch.x - x, { max: q.max ?? 1, ...opt }); if (q.w) yield* move(c, q, q); if (q.wait) yield* c.wait(q.wait); };
  return { k, d: k.d, ch, boom, stick, tool, cy, move, goto, mounts: [c1, c2, c3], *run(c) { for (const q of path) yield* goto(c, q); } };
}
const range = a => `${Math.min(...a).toFixed(0)} to ${Math.max(...a).toFixed(0)} degrees`;
export { M, HZ };
// A lift that keeps its forks level: two equal bars between the chassis and an upright carriage.
// o: px,py lower chassis pivot; s bar spacing; L bar length; a0 start angle; range [lowest, highest] angle; d how far the forks hang under the lower pin; tine length; shape(carriage pin) for another tool
export function fork(o) {
  const k = o.k || kit(), { px, py, s = 0.45, L, a0, range, d = 0.3, tine = 0.9, bw = 0.1, layers = { ch: 1, bar: 2, car: 0 }, live = {}, lever = 1 } = o, P = [px, py], Q = [px, py + s], e0 = add(P, pol(L, a0));
  const ch = k.plate(o.chassis, { l: layers.ch }); for (const [x, r] of o.axles) k.wheel(ch, x, o.floor + r || r, r, { lever: 0, speed: 130, torque: 500, l: o.wl ?? layers.ch, ...live });
  const lo = k.plate(beam(P, e0, bw), { l: layers.bar, m: o.bm || 'wood' }), hi = k.plate(beam(Q, add(e0, [0, s]), bw), { l: layers.bar, m: o.bm || 'wood' });
  const shape = o.shape ? o.shape(s) : [[-0.07, -d - 0.02], [tine, -d - 0.02], [tine, -d + 0.05], [0.07, -d + 0.09], [0.07, s + 0.07], [-0.07, s + 0.07]], car = k.plate(shape.map(q => add(e0, q)), { l: layers.car, m: o.cm || 'steel' });
  k.pin(P, ch, lo); k.pin(Q, ch, hi); k.pin(e0, lo, car); k.pin(add(e0, [0, s]), hi, car);
  const A = [], [bx, by, bw2, bh] = o.mountBox; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 4; j++) A.push([bx + bw2 * i / 10, by + bh * j / 4]); const Bs = []; for (let i = 2; i <= 9; i++) Bs.push([L * i / 10, 0]);
  const poses = [a0]; for (let i = 0; i <= 14; i++) poses.push(range[0] + (range[1] - range[0]) * i / 14); const m = mount(A, Bs, poses.map(t => [q => q, q => add(P, turn(q, t)), P]), { arm: o.arm ?? 0.15 }); if (!m) throw new Error('no place for the lift cylinder');
  const cy = k.cyl(m.a, ch, add(P, turn(m.b, a0)), lo, { len: m.len, mode: 'live', lever, out: 0.4, in: 0.4, force: 20000, ...o.cyl });
  const lenAt = t => M.dist(m.a, add(P, turn(m.b, t))), angFor = y => Math.asin((y - py + d - 0.06) / L) / R; // y = height of the top of the forks at their tips
  return { k, ch, lo, hi, car, cy, m, angFor, tipX: y => px + L * Math.cos(angFor(y) * R), lift: (c, y, opt) => c.len({ [cy.id]: lenAt(angFor(y)) }, opt), to: (c, x, opt) => c.drive(ch, x + ch.x - o.x0, opt) };
}

// hook for crate knobs: the pin is at 0,0, the finger points right at the bottom
export const hook = (n = 0.4, up = 0.27) => [[-0.09, up], [0.04, up], [0.03, -n + 0.06], [0.14, -n + 0.06], [0.14, -n + 0.12], [0.2, -n + 0.12], [0.2, -n], [-0.09, -n]];
export const grab = (crate, n = 0.4, dy = 0) => [crate.x - 0.27, crate.y + crate.h / 2 + 0.2 + n - 0.12 + dy]; // wrist position with the finger just below the knob's droop
// A front loader: one arm and a bucket on it, one cylinder for each. The bucket pin is at the end of the arm.
// path steps: { x: where the bucket pin should be, y: how high the pin is, b: bucket angle (0 level, + curled back, - dumping), v, max, wait }
export const scoop = (len = 1, h = 0.6, d = 0.3) => m => [[len, -d], [len, -d + 0.04], [0.06, -d + 0.08], [0.06, h - d], [-0.06, h - d], m[0] < -0.1 ? [m[0] - 0.05, m[1] + 0.06] : [-0.07, 0.1], m[0] < -0.1 ? [m[0] - 0.05, m[1] - 0.06] : [-0.07, 0], [-0.07, -d]];
export function loader(o) {
  const k = o.k || kit(), { P, L, start, path, shape = scoop(), chassis, axles, floor = 0, live = {}, armBox, force = 20000, kink = [0, 0], bm, speeds = [0.5, 0.5] } = o, tOf = q => q.t ?? Math.asin(Math.max(-1, Math.min(1, (q.y - P[1]) / L))) / R;
  const stops = [start, ...path].map(q => ({ ...q })); let last = start; for (const q of stops) { if (q.y == null && q.t == null) { q.y = last.y; q.t = last.t; } q.b ??= last.b; last = q; q.T = tOf(q); }
  const poses = []; stops.forEach((q, i) => { const p = stops[i - 1] || q; for (let j = 1; j <= 8; j++) poses.push([p.T + (q.T - p.T) * j / 8, p.b + (q.b - p.b) * j / 8]); });
  const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), grid = (xs, ys) => xs.flatMap(a => ys.map(b => [a, b])), fa = t => q => add(P, turn(q, t)), fb = (t, b) => q => add(add(P, pol(L, t)), turn(q, b));
  const m1 = mount(grid(span(armBox[0], armBox[1], 14), span(armBox[2], armBox[3], 5)), grid(span(L * 0.2, L * 0.85, 9), o.off1 || [0, -0.1, -0.2, 0.1]), poses.map(([t]) => [q => q, fa(t), P]), { arm: o.arm1 ?? 0.14 }); if (!m1) throw new Error('no place for the lift cylinder ' + range(poses.map(p => p[0])));
  const m2 = mount(grid(span(L * 0.1, L * 0.8, 10), o.off2 || [0, 0.12, 0.25, 0.4]), o.pins || grid([-0.35, -0.28, -0.2, -0.13], [-0.1, 0, 0.1, 0.2, 0.3]), poses.map(([t, b]) => [fa(t), fb(t, b), add(P, pol(L, t))]), { arm: o.arm2 ?? 0.09 }); if (!m2) throw new Error('no place for the bucket cylinder ' + range(poses.map(p => p[1] - p[0])));
  const [t0, b0] = [stops[0].T, start.b], ch = k.plate(chassis, { m: bm || 'steel', l: 1 }); for (const [x, r] of axles) k.wheel(ch, x, floor + r, r, { lever: 0, speed: 160, torque: 500, l: 1, ...live });
  const arm = k.plate(ears([[0, 0], [L, 0], m1.b, m2.a], 0.07).map(fa(t0)), { l: 2 }), bk = k.plate(shape(m2.b).map(fb(t0, b0)), { l: o.bl ?? 0 }), E = add(P, pol(L, t0)); k.pin(P, ch, arm); k.pin(E, arm, bk);
  const c1 = k.cyl(m1.a, ch, fa(t0)(m1.b), arm, { len: m1.len, lever: 1, mode: 'live', out: speeds[0], in: speeds[0], force, l: 2 }), c2 = k.cyl(fa(t0)(m2.a), arm, fb(t0, b0)(m2.b), bk, { len: m2.len, lever: 2, mode: 'live', out: speeds[1], in: speeds[1], force, l: 0 });
  const L1 = t => M.dist(m1.a, fa(t)(m1.b)), L2 = (t, b) => M.dist(fa(t)(m2.a), fb(t, b)(m2.b)), T0 = ch.x - P[0]; let cur = { T: t0, b: b0 };
  const pose = function* (c, q, { v = 0.5, vb = 60 } = {}) { const T = q.y != null || q.t != null ? tOf(q) : cur.T, b = q.b ?? cur.b, from = cur, D = Math.max(Math.abs(T - from.T) * R * L / v, Math.abs(b - from.b) / vb, 0.05), t1 = c.s.t; for (;;) { const f = Math.min(1, (c.s.t - t1 + 0.05) / D), Ti = from.T + (T - from.T) * f, bi = from.b + (b - from.b) * f; let worst = 0; for (const [y, want, sp] of [[c1, L1(Ti), speeds[0]], [c2, L2(Ti, bi), speeds[1]]]) { const er = want - c.s.len(y.id); worst = Math.max(worst, Math.abs(er)); c.s.levers[y.lever] = Math.abs(er) < 0.004 ? 0 : er / 0.12 / sp; } if (f === 1 && (worst < 0.015 || c.s.t > t1 + D + (q.give ?? 1.2))) break; yield; } cur = { T, b }; };
  const step = function* (c, q) { const go = q.x == null ? null : c.drive(ch, q.x - L * Math.cos((q.both && (q.y != null || q.t != null) ? tOf(q) : cur.T) * R) + T0, { max: q.max ?? 0.8, t: q.time ?? 12, k: q.k ?? 2.5 }), po = q.y != null || q.t != null || q.b != null; if (q.both) yield* c.both(go, pose(c, q, q)); else { if (go) yield* go; if (po) yield* pose(c, q, q); } if (q.wait) yield* c.wait(q.wait); };
  return { k, d: k.d, ch, arm, bk, c1, c2, m1, m2, pose, step, *run(c) { for (const q of path) yield* step(c, q); } };
}

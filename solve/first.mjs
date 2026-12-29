// Solving machines for the first 16 levels that were built (1-10, 21-24, 26, 44).
// drive: [from second, to second, lever 0-3, position -1..1]
import { emptyDesign, addPlate, addWheel, addJoint, addCyl } from '../game/js/model.js';
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const beam = (a, b, w, e = w / 2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1] * w / 2, u[0] * w / 2], p = [a[0] - u[0] * e, a[1] - u[1] * e], q = [b[0] + u[0] * e, b[1] + u[1] * e]; return [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]; };
// Outline given along a line from `o` at angle `deg`: u runs along it, v to its left.
const along = (o, deg, pts) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return pts.map(([u, v]) => [o[0] + u * c - v * s, o[1] + u * s + v * c]); };
const kit = () => {
  const d = emptyDesign();
  return { d, plate: (pts, o) => addPlate(d, pts, o), pin: (q, ...ps) => addJoint(d, 'pin', q, ps), weld: (q, ...ps) => addJoint(d, 'weld', q, ps), motor: (q, a, b, o) => addJoint(d, 'motor', q, [a, b], { mode: 'auto', ...o }), cyl: (a, pa, b, pb, o) => addCyl(d, a, pa, b, pb, o),
    wheel: (on, x, y, r, o) => { const w = addWheel(d, x, y, r); addJoint(d, o ? 'motor' : 'pin', [x, y], [on, w], o ? { mode: 'auto', ...o } : {}); return w; } };
};
const FIRST = {
  1: () => { const k = kit(); k.plate(rect(3, 3.65, 0.6, 0.3)); return { d: k.d }; },
  2: () => { const k = kit(), p = k.plate([[1.2, 3.35], [2.9, 2.35], [3.05, 2.6], [1.35, 3.6]]); k.wheel(p, 1.55, 3.3, 0.28); k.wheel(p, 2.75, 2.58, 0.28); return { d: k.d }; },
  3: () => { const k = kit(), p = k.plate([[1, 0.3], [3.3, 0.3], [3.3, 0.9], [3.1, 0.9], [3, 0.5], [1, 0.5]]); k.wheel(p, 1.35, 0.28, 0.28, { speed: 300 }); k.wheel(p, 2.75, 0.28, 0.28); return { d: k.d }; },
  4: () => { const k = kit(), p = k.plate(rect(1.2, 0.18, 2.3, 0.2)); k.wheel(p, 1.5, 0.22, 0.22, { speed: 360 }); k.wheel(p, 3.1, 0.22, 0.22); return { d: k.d }; },
  5: () => { const k = kit(), p = k.plate([[0.6, 0.02], [0.9, 0.02], [1.2, 0.3], [3.4, 0.3], [3.4, 0.5], [1, 0.5]]); k.wheel(p, 2.6, 0.3, 0.3, { speed: 300 }); return { d: k.d }; },
  6: () => { const k = kit(), p = k.plate([[0.9, 1.35], [2.9, 1.35], [2.9, 2.35], [2.72, 2.35], [2.3, 1.55], [1.5, 1.55], [1.08, 2.35], [0.9, 2.35]]); k.wheel(p, 1.1, 1.35, 0.35, { speed: 190 }); k.wheel(p, 2.7, 1.35, 0.35, { speed: 190 }); return { d: k.d }; },
  7: () => { const k = kit(), p = k.plate(rect(2, 0.3, 2.7, 0.65)), live = { speed: 170, mode: 'live', lever: 0 }; k.wheel(p, 2.5, 0.32, 0.32, live); k.wheel(p, 4.2, 0.32, 0.32, live); const a = k.plate(along([2.3, 0.8], 110, [[-0.1, -0.07], [2.4, -0.07], [2.4, 0.3], [2.26, 0.3], [2.26, 0.07], [-0.1, 0.07]]), { l: 2 }); k.pin([2.3, 0.8], p, a); return { d: k.d, drive: [[1.6, 30, 0, 0.7]] }; },
  8: () => { const k = kit(), p = k.plate([[0.5, 0.22], [3.2, 0.22], [3.2, 0.9], [0.5, 0.9]]); k.wheel(p, 1, 0.26, 0.26, { speed: 300 }); k.wheel(p, 2.7, 0.26, 0.26, { speed: 300 }); return { d: k.d }; },
  9: () => { const k = kit(), b = k.plate([[0.2, 2], [2.7, 2], [2.7, 2.2], [2.58, 3.5], [2.28, 3.5], [1.9, 2.2], [0.2, 2.2]]), a = k.plate(beam([2.43, 3.35], [2.43, 4.62], 0.16, 0.03), { l: 2 }); k.motor([2.43, 3.35], b, a, { dir: -1, speed: 420 }); return { d: k.d }; },
  10: () => { const k = kit(), p = k.plate([[0.6, 0.35], [3.35, 0.35], [3.4, 0.12], [3.55, 0.12], [3.55, 1], [0.6, 1]]); k.wheel(p, 1.3, 0.36, 0.36, { speed: 170 }); k.wheel(p, 2.85, 0.36, 0.36, { speed: 170 }); return { d: k.d }; },
  21: () => { const k = kit(), p = k.plate(rect(2.1, 0, 0.6, 0.85)); k.cyl([0.12, 0.45], null, [2.25, 0.45], p, { len: 2.05, lever: 1, out: 0.5 }); return { d: k.d, drive: [[0, 4, 1, 1]] }; },
  22: () => {
    const k = kit(), base = k.plate([[1, 0], [4.95, 0], [4.95, 1.72], [4.6, 1.72], [4.5, 0.2], [1, 0.2]]), piv = [4.78, 1.58];
    const tray = k.plate(along(piv, 194, [[-0.3, -0.06], [3.3, -0.06], [3.3, -0.55], [3.42, -0.55], [3.42, 0.08], [-0.3, 0.08]]), { l: 2, m: 'wood' }); k.pin(piv, base, tray);
    k.cyl([2.2, 0.1], base, along(piv, 194, [[2.1, 0]])[0], tray, { len: 0.95, lever: 1 }); return { d: k.d, drive: [[1, 6, 1, 1]] };
  },
  23: () => {
    const k = kit(), ch = k.plate([[0.6, 0.35], [3.2, 0.35], [3.3, 0.95], [3.0, 0.95], [2.8, 0.55], [0.6, 0.55]]), h = [3.15, 0.85], live = { mode: 'live', lever: 0, speed: 200 };
    const bed = k.plate([[0.9, 0.72], [3.5, 0.92], [3.5, 1.02], [1.02, 0.84], [1.02, 1.5], [0.9, 1.5]], { l: 2, m: 'wood' }); k.pin([3.15, 0.93], ch, bed); k.wheel(ch, 1, 0.32, 0.32, live); k.wheel(ch, 2.8, 0.32, 0.32, live);
    k.cyl([1.4, 0.45], ch, [2.35, 0.86], bed, { len: 0.95, lever: 1 }); return { d: k.d, drive: [[1, 5.9, 0, 1], [6.4, 12, 1, 1]] };
  },
  24: () => {
    const k = kit(), live = { mode: 'live', lever: 0, speed: 180 }, ch = k.plate([[0.5, 0.35], [3.4, 0.35], [3.4, 0.6], [1, 0.6], [0.9, 1.25], [0.6, 1.25], [0.5, 0.6]]);
    const lo = k.plate(beam([0.75, 0.75], [2.55, 0.75], 0.12), { l: 2, m: 'wood' }), hi = k.plate(beam([0.75, 1.12], [2.55, 1.12], 0.12), { l: 2, m: 'wood' });
    const tray = k.plate([[2.45, 0.66], [3.85, 0.76], [3.85, 1], [3.75, 1], [3.72, 0.88], [2.68, 0.88], [2.65, 1.22], [2.45, 1.22]], { m: 'wood' });
    k.pin([0.75, 0.75], ch, lo); k.pin([0.75, 1.12], ch, hi); k.pin([2.55, 0.75], lo, tray); k.pin([2.55, 1.12], hi, tray); k.wheel(ch, 1, 0.32, 0.32, live); k.wheel(ch, 3, 0.32, 0.32, live);
    k.cyl([1.2, 0.45], ch, [1.75, 0.75], lo, { len: 0.6, lever: 1, force: 12000, out: 0.2 }); return { d: k.d, drive: [[1, 7.6, 0, 1], [8, 14, 1, 1]] };
  },
  26: () => {
    const k = kit(), x0 = 0.9, x1 = 3.42, y = [0.35, 0.98, 1.61], base = k.plate([[0.6, 0], [4.2, 0], [4.2, 0.2], [1.1, 0.2], [1.02, 0.45], [0.78, 0.45], [0.6, 0.2]]), up = [], dn = [];
    for (let i = 0; i < 2; i++) { up.push(k.plate(beam([x0, y[i]], [x1, y[i + 1]], 0.12), { l: 0 })); dn.push(k.plate(beam([x1, y[i]], [x0, y[i + 1]], 0.12), { l: 2 })); k.pin([(x0 + x1) / 2, (y[i] + y[i + 1]) / 2], up[i], dn[i]); }
    const deck = k.plate([[0.78, 1.5], [1.02, 1.5], [1.1, 1.76], [4.1, 1.76], [4.1, 1.88], [0.7, 1.88], [0.7, 1.76]], { m: 'wood' });
    k.pin([x0, y[0]], base, up[0]); k.wheel(dn[0], x1, y[0], 0.15); k.pin([x0, y[1]], dn[0], up[1]); k.pin([x1, y[1]], up[0], dn[1]); k.pin([x0, y[2]], dn[1], deck); k.wheel(up[1], x1, y[2], 0.15);
    const m = [(x0 + x1) / 2, (y[1] + y[2]) / 2]; k.cyl([m[0], 0.1], base, m, up[1], { len: 1.15, lever: 1, force: 15000, out: 0.3 }); return { d: k.d, drive: [[1, 9, 1, 1]] };
  },
  44: () => {
    // Same crane as the mockups. Angles: boom from level, stick from the boom, hook from the stick (degrees, clockwise).
    const R = Math.PI / 180, fr = (o, a) => (x, y = 0) => [o[0] + (x * Math.cos(a * R) - y * Math.sin(a * R)) / 100, o[1] - (x * Math.sin(a * R) + y * Math.cos(a * R)) / 100];
    const geo = (at, b, s, t) => { const F = fr(at, 0), piv = F(39, -54), Bm = fr(piv, b), tip = Bm(140), S = fr(tip, b + s), wrist = S(96), T = fr(wrist, b + s + t); return { F, piv, Bm, tip, S, wrist, T, cyl: [[F(104, -20), Bm(66, -9)], [Bm(52, -25), S(-24)], [S(15, -10), T(0, -20)]] }; };
    const k = kit(), g = geo([0.36, 0.22], -19, 166, -58), out = (f, pts) => pts.map(p => f(...p)), live = { mode: 'live', lever: 0, speed: 150 };
    const ch = k.plate(out(g.F, [[-32, 8], [-32, -34], [-8, -42], [14, -42], [26, -68], [52, -68], [64, -34], [140, -28], [140, 8]]));
    const boom = k.plate(out(g.Bm, [[-11, 0], [-6, -10], [44, -30], [78, -26], [150, -7], [150, 7], [78, -4], [48, -5], [0, 10]]), { l: 2, m: 'wood' }), stick = k.plate(out(g.S, [[-32, -7], [0, -11], [104, -7], [104, 7], [0, 10], [-32, 7]]), { l: 0, m: 'wood' });
    const hook = k.plate(out(g.T, [[-7, -27], [4, -27], [3, 34], [14, 34], [14, 28], [20, 28], [20, 40], [-7, 40]]), { l: 0, m: 'steel' });
    k.pin(g.piv, ch, boom); k.pin(g.tip, boom, stick); k.pin(g.wrist, stick, hook); k.wheel(ch, 0.36, 0.22, 0.22, live); k.wheel(ch, 1.48, 0.22, 0.22, live);
    const c = [[ch, boom, 0.63], [boom, stick, 0.63], [stick, hook, 0.55]].map(([a, b, len], i) => k.cyl(g.cyl[i][0], a, g.cyl[i][1], b, { len, lever: i + 1, l: [1, 2, 0][i], out: 0.2, in: 0.2 }));
    // Where the wrist should be, relative to the rear axle -> the three arm angles that put it there with the hook upright.
    const ik = (X, Y) => { const dx = X - 0.39, dy = Y - 0.54, D = Math.hypot(dx, dy), e = Math.atan2(dy, dx), A = Math.acos((1.4 ** 2 + D * D - 0.96 ** 2) / (2 * 1.4 * D)), up = e + A, st = Math.atan2(dy - 1.4 * Math.sin(up), dx - 1.4 * Math.cos(up)); return [-up / R, (up - st) / R, st / R]; };
    const to = (x, X, Y) => ({ part: ch.id, x: ch.x + x - 0.36, len: Object.fromEntries(geo([0, 0], ...ik(X, Y)).cyl.map(([p, q], i) => [c[i].id, Math.hypot(p[0] - q[0], p[1] - q[1])])) });
    return { d: k.d, go: [to(0.36, 1.7, 1.3), to(1.7, 1.89, 0.635), to(2.12, 1.89, 0.635), to(2.12, 1.89, 0.8), to(2.12, 1.85, 1.1), to(2.12, 1.75, 1.5), to(2.12, 1.6, 1.88), to(3.7, 1.6, 1.88), to(3.72, 2.0, 1.85), to(3.72, 2.3, 1.6), to(3.72, 2.45, 1.3)] };
  },
};

const near = (e, k) => Math.abs(e) < 0.012 ? 0 : Math.max(-1, Math.min(1, e * k));
// go: a list of poses to steer to in turn, the way a careful player would
function* steer({ s, d }, { drive = [], go = [] }) {
  for (let leg = 0; ;) {
    for (const [a, b, l, x] of drive) if (s.t >= a && s.t < b) s.levers[l] = x; const w = go[leg];
    if (w) { s.levers[0] = near(w.x - s.part(w.part).x, 4); const es = d.cyls.map(c => w.len[c.id] - s.len(c.id)), top = Math.max(...es.map(Math.abs)); if (top > 0.012) d.cyls.forEach((c, i) => { s.levers[c.lever] = es[i] / top * Math.min(1, top * 10); }); if (!s.levers[0] && top <= 0.012) leg++; }
    yield;
  }
}
export default Object.fromEntries(Object.entries(FIRST).map(([id, make]) => [id, () => { const ex = make(); return { d: ex.d, run: c => steer(c, ex) }; }]));

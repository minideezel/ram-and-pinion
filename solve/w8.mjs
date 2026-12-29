import { kit, rect, hull, disc, beam, M, frame, add, turn, mount, pol, fork, crane, loader, scoop, R, hook, grab } from './kit.mjs';
const go = v => function* (c) { for (;;) { c.s.levers[0] = v; yield; } }, span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), grid = (xs, ys) => xs.flatMap(x => ys.map(y => [x, y]));
const arc = (c, r, a, b, n) => span(a, b, n).map(t => add(c, pol(r, t))), bowl = (c, r, w, a, b, n) => [...arc(c, r, a, b, n), ...arc(c, r + w, b, a, n)];
export default {
  71: () => { const k = kit(), p = k.cart([[0.5, 0.75], [3.5, 0.75], [3.5, 1.05], [2.6, 1.18], [2.3, 1.18], [2.12, 1.06], [1.88, 1.06], [1.7, 1.18], [1.4, 1.18], [0.5, 1.05]], [[0.58, 0.55], [3.4, 0.55]], { speed: 60, wl: 0, m: 'wood' }); return { d: k.d, *run(c) { yield* c.wait(1.2); yield* c.drive(p, p.x + 9.9, { max: +(process.env.V || 1), t: 60 }); } }; },
  72: () => {
    const k = kit(), H = [2.1, 1.75], ch = k.cart([[0.4, 0.3], [3.8, 0.3], [3.8, 0.42], [2.3, 0.46], [2.18, 1.83], [2.02, 1.83], [1.9, 0.46], [0.4, 0.42]], [[0.6, 0.38], [3.6, 0.38]], { speed: 90, l: 1, wl: 0 });
    const t = k.plate([[0.95, 0.72], [3.25, 0.72], [3.25, 1.9], [3.15, 1.9], [3.15, 0.84], [2.2, 0.84], [2.2, 1.85], [2, 1.85], [2, 0.84], [1.05, 0.84], [1.05, 1.9], [0.95, 1.9]], { l: 2 }); k.pin(H, ch, t); return { d: k.d, *run(c) { yield* c.wait(1.5); yield* c.drive(ch, ch.x + 11.6, { max: 0.9, t: 60 }); } };
  },
  73: () => {
    const k = kit(), deck = k.plate([[0.95, 1], [3.45, 1], [3.45, 1.2], [2.65, 1.49], [2.4, 1.48], [2.3, 1.44], [2.1, 1.44], [2, 1.48], [1.75, 1.49], [0.95, 1.2]], { l: 2, m: 'wood' }); for (const x of [1.05, 3.35]) { const b = k.plate([[x - 0.62, 0.3], [x - 0.42, 0.3], [x, 0.85], [x + 0.42, 0.3], [x + 0.62, 0.3], [x + 0.1, 1.15], [x - 0.1, 1.15]], { l: 1 }); k.pin([x, 1.07], deck, b); for (const s of [-0.5, 0.5]) k.wheel(b, x + s, 0.38, 0.38, { lever: 0, speed: 60, torque: 500, l: 0 }); }
    return { d: k.d, *run(c) { yield* c.wait(1.2); yield* c.drive(deck, deck.x + 11.1, { max: +(process.env.V || 1), t: 60 }); } };
  },
  74: () => { const f = fork({ floor: 0, x0: 0, px: 1.4, py: 0.5, s: 0.4, L: 2.6, a0: 8, range: [7, 62], d: -0.55, tine: 0.6, chassis: [[0.05, 0.02], [2.9, 0.02], [2.9, 0.2], [1.6, 0.35], [1.5, 1], [1.3, 1], [1.2, 0.35], [0.05, 0.25]], axles: [], mountBox: [1.7, 0.06, 1.1, 0.12], shape: s => [[-0.07, -0.07], [0.07, -0.07], [0.07, 0.62], [0.5, 0.62], [0.5, 0.7], [-0.25, 0.7], [-0.25, 0.62], [-0.07, 0.62]] }); return { d: f.k.d, *run(c) { yield* c.wait(1); yield* c.len({ [f.cy.id]: M.dist(f.m.a, add([1.4, 0.5], turn(f.m.b, 60))) }, { rate: 0.7 }); } }; },
  76: () => { const k = kit(), p = k.cart([[0.1, 0.06], [4.1, 0.06], [4.1, 0.32], [2.8, 0.36], [0.1, 0.8]], [[0.5, 0.4], [2.6, 0.4]], { speed: 700, torque: 900, wl: 0 }); return { d: k.d, *run(c) { yield* c.until(s => (s.levers[0] = 1, c.x(p) - p.x > +(process.env.X || 1.2)), 5); yield* c.hold(0, -1, 1); } }; },
  77: () => {
    const k = kit(), C = [2.5, 2.1], q = [k.plate(bowl(C, 1.55, 0.09, 180, 272, 12)), k.plate(bowl(C, 1.55, 0.09, 268, 360, 12), { l: 0 })], ch = k.plate([[0.8, 0.3], [4.2, 0.3], [4.2, 0.42], [2.75, 0.5], [2.2, 0.5], [0.8, 0.42]], { l: 2 }); k.weld([2.5, 0.48], q[0], q[1]); k.weld([2.4, 0.47], q[0], ch); for (const x of [1, 4]) k.wheel(ch, x, 0.3, 0.3, { lever: 0, speed: 300, torque: 500, l: 1 });
    return { d: k.d, *run(c) { yield* c.drive(ch, ch.x + 8.5 - (C[0] - 1.33), { max: 0.9, t: 5.8, tol: 0.015 }); } };
  },
  75: () => {
    const k = kit(), C = [3.2, 1.8], r = 0.1, L = 1.5, a0 = 62;
    const arm = k.plate([[-1, -0.25], [-0.6, -0.25], [-0.5, -0.05], [L + 0.06, -0.05], [L + 0.06, 0.05], [-0.5, 0.05], [-0.6, 0.25], [-1, 0.25]].map(frameAt(C, a0)), { l: 2 }), B = M.addWheel(k.d, ...C, 0.8, { l: 1 }); k.pin(C, null, arm); k.weld(add(C, pol(0.5, a0)), arm, B);
    const T = add(C, pol(L, a0)), bk = k.plate([[0.05, 0.05], [-0.06, 0.05], [-0.14, -0.1], [-0.62, -0.12], [-0.62, -0.46], [0.6, -0.46], [0.66, -0.12], [0.61, -0.12], [0.54, -0.36], [0.22, -0.36], [0.12, -0.12]].map(q => add(T, q)), { l: 0 }); k.pin(T, arm, bk);
    const S = add(C, pol(0.8 + r - 0.002, 122)), lv = k.plate([[1.5, 2.5], [S[0] + 0.1, S[1] - 0.06], [S[0] + 0.15, 3.4], [1.9, 3.4], [1.5, 2.75]], { l: 0 }); k.pin([1.6, 2.6], null, lv); k.wheel(lv, ...S, r, { l: 1, lever: 0, speed: 600, torque: 400, dir: -1 });
    return { d: k.d, *run(c) { yield* c.wait(1); const A = () => c.s.part(arm.id).a / R + a0; for (;;) { const e = A() + 34; c.s.levers[0] = Math.max(-0.5, Math.min(0.5, e / 40)) * Math.min(1, (c.s.t - 1) / 1.5 + 0.1); yield; } } };
  },
  78: () => {
    const k = kit(), P = [4.1, 2], a0 = 214, L = 1.75, F = t => q => add(P, turn(q, t)), m = mount([[2.4, 0.2]], grid(span(0.5, 1.5, 14), [0.1, 0.16, 0.25]), span(a0, 142, 12).map(t => [q => q, F(t), P]), { arm: 0.2 }), arm = k.plate([[-0.32, -0.16], [-0.3, 0], [m.b[0] - 0.1, 0], [m.b[0] - 0.05, m.b[1] + 0.05], [m.b[0] + 0.05, m.b[1] + 0.05], [m.b[0] + 0.1, 0], [L + 0.12, 0], [L + 0.12, -0.36], [L + 0.04, -0.36], [L, -0.12], [0, -0.12]].reverse().map(F(a0)), { l: 1 }); k.pin(P, null, arm);
    const y = k.cyl([2.4, 0.2], null, F(a0)(m.b), arm, { len: m.len, lever: 1, mode: 'live', out: 0.3, in: 0.3, l: 2 }), Lt = t => M.dist([2.4, 0.2], F(t)(m.b));
    const Q = [8.44, 0.8], G = t => q => add(Q, turn(q, t)), b0 = 162, b1 = 197, S = [0, 0.4], base = k.plate([[5.35, 0.03], [8.6, 0.03], [8.6, 1.42], [8.3, 1.42], [8.2, 0.3], [6.9, 0.24], [5.35, 0.42]], { l: 1 }); k.pin([5.5, 0.3], null, base); k.pin([7, 0.15], null, base); const e = add(Q, pol(2.2, b0)), n = mount(grid(span(5.6, 8, 14), [0.1, 0.16]), grid(span(0.4, 1.9, 12), [0, 0.1, -0.1]), span(b0, b1, 10).map(t => [q => q, G(t), Q]), { arm: 0.12 });
    const lo = k.plate(hull([...beam([0, 0], [2.2, 0], 0.1), add(n.b, [0, 0.05]), add(n.b, [0, -0.05])]).map(G(b0)), { l: 2, m: 'wood' }), hi = k.plate(beam(add(Q, S), add(e, S), 0.1), { l: 2, m: 'wood' }), pl = k.plate([[-1.1, 0.04], [-1, -0.1], [0.07, -0.1], [0.07, 0.47], [-0.07, 0.47], [-0.09, 0.06], [-0.2, 0], [-0.5, 0], [-1.1, 0.1]].map(q => add(e, q)), { l: 0, m: 'wood' }); k.pin(Q, base, lo); k.pin(add(Q, S), base, hi); k.pin(e, lo, pl); k.pin(add(e, S), hi, pl);
    const z = k.cyl(n.a, base, G(b0)(n.b), lo, { len: n.len, lever: 2, mode: 'live', out: 0.4, in: 0.4, force: 20000, l: 0 }); return { d: k.d, *run(c) { yield* c.wait(0.6); const up = c.len({ [y.id]: Lt(142) }, { rate: 0.3, t: 20 }); yield* c.until(s => (s.cargo(0).x > 5.35 || (up.next(), false)), 25); yield* c.wait(1); yield* c.len({ [z.id]: M.dist(n.a, G(b1)(n.b)) }, { rate: 0.6 }); } };
  },
  79: () => {
    const f = fork({ floor: 0, x0: 0, px: 2.1, py: 1.45, s: 0.4, L: 1.83, a0: 5, range: [-33, 5], d: -0.2, tine: 0.4, chassis: [[0.05, 0.3], [2.42, 0.3], [2.42, 0.45], [2.25, 0.6], [2.2, 1.95], [2, 1.95], [1.8, 0.8], [0.05, 0.8]], axles: [[0.45, 0.35], [2, 0.35]], live: { mode: 'auto', speed: 220, torque: 200 }, mountBox: [1.5, 0.36, 0.85, 0.07], arm: 0.25, cyl: { mode: 'auto', dir: -1, in: 0.05 }, cm: 'wood', shape: s => [[-0.06, -0.12], [0.64, -0.12], [0.64, 0.15], [0.57, 0.15], [0.46, 0.14], [0.4, 0], [0.24, 0], [0.18, 0.14], [0.06, 0.2], [0.05, s + 0.06], [-0.05, s + 0.06]] }); return { d: f.k.d };
  },
  80: () => {
    const k = kit(), ch = k.cart([[1.2, 0.32], [3, 0.32], [3, 0.4], [2.2, 0.4], [2.1, 0.47], [2, 0.4], [1.2, 0.4]], [[1.3, 0.38], [2.9, 0.38]], { speed: 60, torque: 700, wl: 0 }), P = [2.1, 0.42], t = k.plate([[1.2, 0.5], [2, 0.38], [2.2, 0.38], [3, 0.5], [3, 0.62], [2.4, 0.62], [2.4, 0.67], [2.34, 0.67], [2.33, 0.6], [1.87, 0.6], [1.86, 0.67], [1.8, 0.67], [1.8, 0.62], [1.2, 0.62]], { l: 2 }); k.pin(P, ch, t);
    const y = k.cyl([2.72, 0.35], ch, [2.8, 0.6], t, { len: 0.26, lever: 1, mode: 'live', out: 0.3, in: 0.3, force: 20000, l: 0 }); return { d: k.d, *run(c) { yield* c.wait(1); const x1 = ch.x + 11; while (Math.abs(c.x(ch) - x1) > 0.05) { const a = c.s.part(t.id).a / R; c.s.levers[1] = Math.max(-1, Math.min(1, -a / 4)); c.s.levers[0] = Math.min(+(process.env.V || 1), (x1 - c.x(ch)) * 3); yield; } void y; } };
  },
};
function frameAt(o, a) { return q => add(o, turn(q, a)); }

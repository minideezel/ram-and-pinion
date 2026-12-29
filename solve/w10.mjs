import { kit, rect, hull, disc, beam, M, frame, add, sub, turn, mount, pol, fork, crane, loader, scoop, R, hook, grab } from './kit.mjs';
import { star } from './w9.mjs';
const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), grid = (xs, ys) => xs.flatMap(x => ys.map(y => [x, y]));
export default {
  91: () => {
    const k = kit(), w = { speed: 90, torque: 900, wl: 1 };
    const a = k.cart([[0.1, 0.45], [4.15, 0.48], [4.15, 0.58], [3.12, 0.6], [3.1, 1.1], [3, 1.1], [2.9, 0.7], [1.4, 0.9], [1.4, 1.7], [0.1, 1.7]], [[0.5, 0.35], [2.1, 0.35]], { ...w, l: 0, lever: 0 });
    const x = 7.65, b = k.cart([[x, 0.55], [x + 0.5, 0.45], [11.95, 0.45], [11.95, 2.3], [10.4, 2.3], [10.35, 0.8], [x + 1.22, 0.7], [x + 1.2, 1.1], [x + 1.08, 1.1], [x + 1.05, 0.66], [x + 0.35, 0.66]], [[10.35, 0.35], [11.65, 0.35]], { ...w, l: 2, lever: 1 });
    return { d: k.d, *run(c) { yield* c.wait(0.8); yield* c.drive(a, a.x + 2.18, { max: 0.5 }); yield* c.drive(b, b.x - 2.62, { l: 1, max: 0.5, t: 20 }); yield* c.wait(0.5); yield* c.drive(a, a.x + 0.4, { max: 0.4 }); const s1 = c.s.t; yield* c.until(s => (s.levers[1] = Math.min(1, (s.t - s1) / 3), s.cargo(0).x > 12.6), 20); yield* c.hold(1, 0.3, 1); } };
  },
  92: () => {
    const k = kit(), ch = k.cart([[0.7, 0.3], [3.5, 0.3], [3.5, 0.94], [2.55, 0.94], [2.55, 0.42], [1.65, 0.42], [1.65, 0.94], [0.7, 0.94]], [[0.72, 0.62], [3.48, 0.62]], { speed: 150, torque: 900, wl: 0 }), lid = k.plate([[1.5, 0.84], [2.7, 0.84], [2.7, 0.94], [1.5, 0.94]], { l: 1 }); k.weld([1.57, 0.89], ch, lid); k.weld([2.63, 0.89], ch, lid);
    return { d: k.d, *run(c) { yield* c.wait(0.6); yield* c.until(s => (s.levers[0] = 0.6, s.buttons[0]), 15); yield* c.wait(1.6); yield* c.until(s => (s.levers[0] = -0.7, s.cargo(0).x > 14), 25); } };
  },
  93: () => {
    const H = [7, 1.5], D = 1.05, K0 = [3, 1.5];
    const f = fork({ floor: 0, x0: 0, px: 1.15, py: 0.95, s: 0.35, L: 1.6, a0: 18, range: [-20, 20], d: 0, chassis: [[0.05, 0.3], [2.6, 0.3], [2.6, 0.5], [1.4, 0.6], [1.25, 1.42], [0.05, 1.42]], axles: [[0.45, 0.35], [2.2, 0.35]], mountBox: [1.4, 0.36, 1.1, 0.1], live: { speed: 100 }, shape: s => [[-0.07, -0.07], [0.42, -0.07], [0.42, 0.1], [0.07, 0.1], [0.07, s + 0.06], [-0.07, s + 0.06]] });
    const k = f.k, e = add([1.15, 0.95], pol(1.6, 18)), K = add(e, [0.33, 0.02]); void K0;
    const bar = k.plate([[-0.06, -0.09], [1.0, -0.09], [1.04, 0], [1.0, 0.09], [-0.06, 0.09]].map(q => add(K, q)), { l: 1, m: 'wood' }), wt = k.plate([[-0.42, -0.62], [-0.02, -0.62], [0.06, 0.08], [-0.06, 0.08]].map(q => add(K, q)), { l: 1 }); k.weld(add(K, [0, 0.04]), bar, wt); k.pin(K, f.car, bar, wt);
    const a = y => Math.asin((y - 0.95 - 0.02) / 1.6) / R, kx = y => 1.15 + 1.6 * Math.cos(a(y) * R) + 0.33, len = y => M.dist(f.m.a, add([1.15, 0.95], turn(f.m.b, a(y))));
    return { d: k.d, *run(c) { yield* c.wait(1); yield* c.len({ [f.cy.id]: len(1.5) }, { rate: 0.5 }); yield* c.wait(1.5); yield* f.to(c, H[0] - D - kx(1.5), { max: 0.5, t: 15 });
      for (let p = 0; p <= 62; p += 2) { const y = H[1] - D * Math.sin(p * R), x = H[0] - D * Math.cos(p * R) - kx(y); yield* c.both(c.len({ [f.cy.id]: len(y) }, { rate: 0.6, t: 1.5 }), c.drive(f.ch, x + f.ch.x, { max: 0.5, t: 0.7 })); } } };
  },
  94: () => {
    const k = kit(), ch = k.cart([[0.1, 0.45], [4.3, 0.45], [4.3, 0.65], [3.1, 0.75], [3.05, 1.5], [2.93, 1.5], [2.9, 0.8], [1.5, 0.8], [1.47, 1.5], [1.35, 1.5], [1.3, 0.75], [0.1, 0.65]], [[0.6, 0.45], [3.8, 0.45]], { speed: 400, torque: 1500, wl: 0 });
    return { d: k.d, *run(c) { yield* c.wait(1.5); const X = ch.x + 12.9; for (;;) { const er = X - c.x(ch), v = Math.sign(er) * Math.min(+(process.env.V || 2.2), Math.sqrt(2 * 0.7 * Math.abs(er))); c.s.levers[0] = v / (400 * R * 0.45); yield; } } };
  },
  95: () => {
    const f = fork({ floor: 0, x0: 0, px: 1.75, py: 0.6, s: 0.4, L: 1.95, a0: -8, range: [-8, 52], d: 0.27, shape: s => [[-0.07, -0.29], [0.7, -0.29], [0.7, -0.22], [0.07, -0.21], [0.07, s + 0.07], [-0.07, s + 0.07]], chassis: [[0.05, 0.25], [3.1, 0.25], [3.1, 0.42], [1.95, 0.55], [1.85, 1.1], [1.65, 1.1], [1.5, 1.3], [0.05, 1.3]], axles: [[0.45, 0.4], [2.75, 0.3]], mountBox: [1.9, 0.3, 1.1, 0.1], live: { speed: 110 } });
    return { d: f.k.d, *run(c) { yield* c.wait(0.5); const X = (x, y) => x - f.tipX(y); yield* f.to(c, X(4.46, 0.12), { max: 0.5 }); yield* f.lift(c, 0.55, { rate: 0.5, tol: 0.005 }); yield* f.to(c, X(8, 0.55), { max: 0.7, t: 30 }); yield* f.lift(c, 1, { rate: 0.6, tol: 0.005 }); yield* f.to(c, X(11.6, 1), { max: 0.5, t: 30 }); yield* f.lift(c, 1.9, { rate: 0.7 }); yield* f.to(c, X(13.3, 1.9), { max: 0.4, t: 12 }); } };
  },
  96: () => {
    const k = kit(), P = [0.5, 0.2], a = k.plate(beam(P, [0.66, 1.65], 0.14), { l: 2 }); k.pin(P, null, a); k.cyl([1.7, 0.2], null, [0.56, 0.76], a, { len: 1.1, mode: 'auto', dir: 1, out: 0.3, in: 0.3, l: 2 });
    const ch = k.cart([[0.5, 0.35], [4.2, 0.35], [4.2, 0.55], [3.9, 0.6], [3.85, 2.55], [3.72, 2.55], [3.68, 1.04], [2.45, 1.04], [2.42, 1.5], [2.3, 1.5], [2.25, 0.8], [0.5, 0.6]], [[0.95, 0.5], [3.3, 0.5]], { mode: 'auto', speed: 90, torque: 300, l: 1, wl: 0 }); void ch; return { d: k.d };
  },
  97: () => {
    const k = kit(), ch = k.cart([[4.7, 0.35], [7.9, 0.35], [7.9, 0.55], [7.6, 0.6], [7.5, 1.2], [7.3, 1.2], [7.1, 0.8], [4.7, 0.8]], [[5.1, 0.42], [7.2, 0.42]], { speed: 100, torque: 1200, wl: 0 }), P = [7.4, 1.1], L = 1.12, f = t => q => add(P, turn(q, t));
    const m = mount(grid(span(4.9, 7.7, 22), [0.45, 0.5, 0.7]), grid(span(0.2, 0.9, 10), [0, 0.1, -0.1, 0.2]), span(-25, 36, 10).map(t => [q => q, f(t), P]), { arm: 0.12 }), arm = k.plate([[-0.08, -0.07], [L, -0.07], [L + 0.02, -0.56], [L + 0.12, -0.56], [L + 0.2, 0.07], [m.b[0] + 0.06, Math.max(0.07, m.b[1] + 0.06)], [m.b[0] - 0.06, Math.max(0.07, m.b[1] + 0.06)], [-0.08, 0.07]].map(f(20)), { l: 2 }); k.pin(P, ch, arm);
    const y = k.cyl(m.a, ch, f(20)(m.b), arm, { len: m.len, lever: 1, mode: 'live', out: 0.3, in: 0.3, force: 500, l: 0 }), len = t => M.dist(m.a, f(t)(m.b));
    return { d: k.d, *run(c) { yield* c.wait(0.5); yield* c.len({ [y.id]: len(34) }, { rate: 0.6, t: 5 }); yield* c.drive(ch, ch.x + 6.8, { max: 0.6, t: 25 }); yield* c.wait(0.5); yield* c.len({ [y.id]: len(+(process.env.HK || 0)) }, { rate: 0.5, t: 4 }); yield* c.both(c.drive(ch, ch.x - 5.7, { max: 0.5, t: 60 }), (function* () { for (let i = 0; i < 700; i++) { c.s.levers[1] = -1; yield; } })()); } };
  },
  98: () => {
    const k = kit(), ch = k.plate([[0.05, 0.42], [4.75, 0.42], [4.75, 0.55], [2.95, 0.8], [2.93, 1.2], [2.83, 1.2], [2.81, 0.8], [1.99, 0.8], [1.97, 1.2], [1.87, 1.2], [1.85, 0.8], [0.05, 0.55]], { l: 1 }); for (const x of [0.36, 1.38, 2.4, 3.42, 4.44]) k.wheel(ch, x, 0.35, 0.35, { lever: 0, speed: 100, torque: 700, l: 0 });
    return { d: k.d, *run(c) { yield* c.wait(1); yield* c.drive(ch, ch.x + 15.4, { max: 0.9, t: 60 }); } };
  },
  99: () => loader({ P: [1.9, 1.15], L: 1.75, armBox: [1.4, 3, 0.35, 0.6], arm1: 0.12, chassis: [[0.05, 0.3], [3, 0.3], [3, 0.5], [2.2, 0.7], [2, 1.25], [1.8, 1.25], [1.5, 1.4], [0.05, 1.4]], axles: [[0.5, 0.42], [2.6, 0.42]], live: { speed: 100, torque: 900 }, shape: scoop(0.72, 0.62, 0.12), start: { y: 0.3, b: 0 }, pins: grid([-0.28, -0.2], [0, 0.1, 0.2, 0.3]),
    path: [{ y: 0.17 }, { x: 6.05, max: 0.6, time: 9 }, { x: 5, max: 0.6 }, { y: 0.17 }, { x: 6.3, max: 0.6, time: 6 }, { x: 5, max: 0.6 }, { y: 1.2 }, { x: 7.8, max: 0.4, time: 14 }, { y: 0.17, b: 0 }, { x: 9.02, max: 0.4, time: 9 }, { y: 0.5 }, { x: 11.1, max: 0.4 }, { y: 2.05 }, { x: 12.9, max: 0.4 }] }),
  100: () => {
    const f = fork({ floor: 0, x0: 0, px: 2.2, py: 0.72, s: 0.4, L: 1.85, a0: 3, range: [0, 52], d: -0.05, chassis: [[0.05, 0.35], [3.2, 0.35], [3.2, 0.5], [2.4, 0.65], [2.3, 1.22], [2.1, 1.22], [1.9, 1], [0.05, 1.1]], axles: [[0.55, 0.45], [2.8, 0.45]], mountBox: [2.3, 0.4, 0.85, 0.08], live: { speed: 60, torque: 900 }, wl: 0, layers: { ch: 1, bar: 2, car: 0 }, cm: 'wood', shape: s => [[-0.06, -0.06], [0.45, -0.06], [0.45, 0.2], [0.38, 0.2], [0.3, 0.08], [0.24, 0.05], [0.18, 0.05], [0.12, 0.08], [0.06, 0.2], [0.05, s + 0.06], [-0.06, s + 0.06]] });
    const up = t => M.dist(f.m.a, add([2.2, 0.72], turn(f.m.b, t)));
    return { d: f.k.d, max: 120, *run(c) { yield* c.wait(1); yield* c.drive(f.ch, f.ch.x + 11.2, { max: +(process.env.V || 0.8), t: 80 }); yield* c.len({ [f.cy.id]: up(44) }, { rate: 0.5, t: 20 }); yield* c.drive(f.ch, f.ch.x + 12.75, { max: 0.6, t: 15 }); yield* c.len({ [f.cy.id]: up(36) }, { rate: 0.3, t: 9 }); } };
  },
};

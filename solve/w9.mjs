import { kit, rect, hull, disc, beam, M, frame, add, sub, turn, mount, pol, fork, crane, loader, scoop, R, hook, grab } from './kit.mjs';
const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), grid = (xs, ys) => xs.flatMap(x => ys.map(y => [x, y]));
// a wheel with n legs: r out, q in, w half width of a foot in degrees
export const star = (c, n, r, q, w = 14, a0 = -90) => Array.from({ length: n }, (_, i) => { const a = a0 + i * 360 / n; return [add(c, pol(r, a - w)), add(c, pol(r, a + w)), add(c, pol(q, a + 180 / n))]; }).flat();
export default {
  81: () => {
    const k = kit(), ch = k.plate([[0.5, 0.6], [3.3, 0.6], [3.3, 1.5], [3.18, 1.5], [3.1, 0.78], [0.72, 0.78], [0.62, 1.5], [0.5, 1.5]], { l: 1, m: 'wood' });
    for (const x of [0.72, 3.01]) { const w = k.plate(star([x, 0.68], 4, 0.56, 0.26, 12, -45), { l: 0, m: 'rubber' }); k.motor([x, 0.68], ch, w, { lever: 0, speed: 60, torque: 1500 }); }
    return { d: k.d, *run(c) { yield* c.wait(1); yield* c.drive(ch, ch.x + 10.4, { max: +(process.env.V || 1), t: 60 }); } };
  },
  82: () => {
    const k = kit(), ch = k.plate([[-1.6, 0.45], [1.7, 0.45], [1.7, 0.6], [0.62, 0.72], [0.55, 1.6], [0.43, 1.6], [0.4, 0.75], [-0.4, 0.75], [-0.43, 1.6], [-0.55, 1.6], [-0.62, 0.72], [-1.6, 0.6]], { l: 1, m: 'wood' });
    for (const x of [-1.3, 1.35]) k.wheel(ch, x, 0.6, 0.6, { l: 0, lever: 0, speed: 900, torque: 1000 });
    return { d: k.d, *run(c) { yield* c.wait(0.6); const V = +(process.env.V || 0.7); while (c.x(ch) < 8.4) { c.s.levers[0] = V; yield; } while (c.x(ch) < 13) { c.s.levers[0] = +(process.env.U || 0.8); yield; } yield* c.drive(ch, 16.6, { max: 0.5, t: 20 }); } };
  },
  83: () => {
    const k = kit(), P = [2.3, 1.6], base = k.plate([[1.5, 0.05], [3.1, 0.05], [3.1, 0.35], [2.42, 1.75], [2.18, 1.75], [1.5, 0.35]], { l: 1 }); for (const q of [[1.6, 0.2], [3, 0.2]]) k.pin(q, null, base);
    const a = 211, L = 1.6, arm = k.plate([[-0.2, 0.07], [-0.2, -0.07], [L - 0.3, -0.07], [L - 0.2, -0.12], [L - 0.15, -0.03], [L + 0.18, -0.03], [L + 0.22, -0.22], [L + 0.3, -0.22], [L + 0.3, 0.05], [L - 0.3, 0.07]].map(q => add(P, turn(q, a))), { l: 2, m: 'wood' }); k.motor(P, base, arm, { lever: 0, speed: +(process.env.V || 340), torque: 1500 });
    return { d: k.d, *run(c) { yield* c.wait(1.2); const A = () => c.s.part(arm.id).a / R; while (A() > -(process.env.A || 80)) { c.s.levers[0] = 1; yield; } } };
  },
  84: () => {
    const k = kit(), r = 0.34, a = k.plate([[0.36, 0.02], [4.3, 0.02], [4.3, 0.42], [2.75, 0.46], [2.75, 1.4], [2.65, 1.4], [2.63, 1.02], [1.77, 1.02], [1.75, 1.4], [1.65, 1.4], [1.65, 0.46], [0.36, 0.42]], { l: 1, m: 'wood' }), b = k.plate([[0.06, 0.02], [4.0, 0.02], [4.0, 0.4], [0.06, 0.4]], { l: 2, m: 'wood' });
    for (const x of [1.1, 3.6]) { const q = [x, 0.24], w = k.plate(beam(q, [x - r, 0.24], 0.14), { l: 0 }); k.motor(q, a, w, { lever: 0, speed: +(process.env.V || 150), torque: 1500 }); k.pin([x - r, 0.24], w, b); }
    return { d: k.d, *run(c) { yield* c.wait(1); yield* c.until(s => (s.levers[0] = 1, c.x(a) - a.x > 11.6), 80); } };
  },
  85: () => {
    const k = kit(), r = 0.36, a = k.plate([[0.42, 0.14], [0.6, 0.02], [4.2, 0.02], [4.38, 0.14], [4.38, 0.4], [2.75, 0.46], [2.75, 1.4], [2.65, 1.4], [2.63, 1.05], [1.77, 1.05], [1.75, 1.4], [1.65, 1.4], [1.65, 0.46], [0.42, 0.4]], { l: 1, m: 'wood' }), b = k.plate([[0.05, 0.14], [0.23, 0.02], [3.83, 0.02], [4.01, 0.14], [4.01, 0.4], [0.05, 0.4]], { l: 2, m: 'wood' });
    const rod = k.plate(beam([1.1, 0.4], [3.6, 0.4], 0.09), { l: 0, m: 'wood' });
    [1.1, 3.6].forEach((x, i) => { const q = [x, 0.24], w = k.plate(hull([...beam(q, [x - r, 0.24], 0.13), ...beam(q, [x, 0.4], 0.1)]), { l: 0 }); if (i) k.pin(q, a, w); else k.motor(q, a, w, { lever: 0, speed: +(process.env.V || 170), torque: 1500 }); k.pin([x - r, 0.24], w, b); k.pin([x, 0.4], w, rod); });
    return { d: k.d, *run(c) { yield* c.wait(1); yield* c.until(s => (s.levers[0] = 1, c.x(a) - a.x > 13), 80); } };
  },
  86: () => {
    const k = kit(), ch = k.cart([[0.1, 0.42], [4.1, 0.42], [4.1, 0.6], [3.05, 0.72], [2.98, 1.9], [2.86, 1.9], [2.84, 0.78], [1.36, 0.78], [1.34, 1.9], [1.22, 1.9], [1.15, 0.72], [0.1, 0.6]], [[0.55, 0.5], [3.6, 0.5]], { speed: 120, torque: 900, wl: 0 }); return { d: k.d, *run(c) { yield* c.wait(1); yield* c.drive(ch, ch.x + 12.6, { max: 0.9, t: 60 }); } };
  },
  87: () => {
    const k = kit(), r = 0.3, P = [1.75, 1.42], W = [3.27, 0.62], ch = k.plate([[1.15, 0.2], [1.95, 0.2], [1.95, 1.55], [3.1, 1.62], [3.1, 2.1], [3.02, 2.1], [3, 1.74], [1.6, 1.74], [1.58, 2.1], [1.5, 2.1], [1.48, 1.6], [1.15, 1.5]], { l: 1, m: 'wood' }), arm = k.plate(beam(P, W, 0.13), { l: 2 }); k.pin(P, ch, arm);
    for (const y of [0.36, 1.32]) k.wheel(ch, 1.3 + 0.005, y, r, { l: 0, lever: 0, speed: 90, torque: 900, dir: -1 }); k.wheel(arm, ...W, r, { l: 0, lever: 0, speed: 90, torque: 900 });
    const e = add(P, turn([0.95, 0], ang2(P, W))), y = k.cyl([1.85, 0.32], ch, e, arm, { len: M.dist([1.85, 0.32], e), lever: 1, mode: 'live', out: 0.2, in: 0.2, force: 8000, l: 0 });
    return { d: k.d, *run(c) { yield* c.wait(1); yield* c.hold(1, 1, 1.5); yield* c.until(s => (s.levers[0] = 1, s.levers[1] = 1, s.cargo(0).y > 4.9), 40); yield* c.wait(1); void y; } };
  },
  88: () => {
    const k = kit(), ch = k.cart([[0.7, 0.7], [3.46, 0.7], [3.46, 0.9], [2.5, 0.92], [2.46, 1.5], [2.38, 1.5], [2.36, 0.88], [1.8, 0.88], [1.78, 1.5], [1.7, 1.5], [1.66, 0.92], [0.7, 0.9]], [[0.84, 0.8], [3.32, 0.8]], { speed: 60, torque: 1200, wl: 0 }); return { d: k.d, *run(c) { yield* c.wait(1.5); yield* c.drive(ch, ch.x + 12.2, { max: 1, t: 70 }); } };
  },
  89: () => {
    const k = kit(), P = [2.7, 1.9], a = 213, L = 2.05, S = 0.85, T = t => q => add(P, turn(q, t));
    const arm = k.plate([[-S - 0.08, 0.08], [-S - 0.08, -0.08], [L - 0.3, -0.05], [L - 0.2, -0.12], [L - 0.15, -0.03], [L + 0.18, -0.03], [L + 0.22, -0.2], [L + 0.3, -0.2], [L + 0.3, 0.05], [0, 0.1]].map(T(a)), { l: 1, m: 'wood' }); k.pin(P, null, arm);
    const Q = T(a)([-S, 0]), W = +(process.env.W || 0.55), cw = k.plate([[Q[0] - W, Q[1] - 1.2], [Q[0] + W, Q[1] - 1.2], [Q[0] + W, Q[1] - 0.3], [Q[0] + 0.1, Q[1] + 0.1], [Q[0] - 0.1, Q[1] + 0.1], [Q[0] - W, Q[1] - 0.3]], { l: 2 }); k.pin(Q, arm, cw);
    return { d: k.d };
  },
  90: () => {
    const k = kit(), r = +(process.env.S || 0.62), ch = k.plate([[0.4, 0.55], [0.9, 0.55], [1.4, 0.72], [2.9, 0.72], [3.3, 0.55], [3.8, 0.55], [3.8, 0.75], [2.9, 0.9], [2.88, 1.6], [2.76, 1.6], [2.74, 0.9], [1.86, 0.9], [1.84, 1.6], [1.72, 1.6], [1.7, 0.9], [0.4, 0.75]], { l: 1, m: 'wood' }); for (const x of [0.75, 3.45]) { const w = k.plate(star([x, 0.68], 4, r, 0.28, 11, -45), { l: 0, m: 'rubber' }); k.motor([x, 0.68], ch, w, { lever: 0, speed: +(process.env.V || 60), torque: 1500 }); }
    return { d: k.d, *run(c) { yield* c.wait(1); yield* c.drive(ch, ch.x + 13.4, { max: 1, t: 85 }); } };
  },
};
const ang2 = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) / R;

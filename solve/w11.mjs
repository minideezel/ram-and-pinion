import { kit, rect, hull, disc, beam, M, add, turn, mount, pol, fork, crane, R } from './kit.mjs';
// A cart with one long arm: a cylinder lifts it, and the magnet dangles from its end. Lever A drives, B lifts, D switches.
const boom = o => {
  const { k = kit(), P, L, a0, range, s = 0.4, chassis, axles, mountBox: [bx, by, bw, bh], live = {}, w = 0.12, cyl = {} } = o, tip = add(P, pol(L, a0)), hang = s / 2 - 0.05;
  const ch = k.plate(chassis); for (const [x, r] of axles) k.wheel(ch, x, r, r, { lever: 0, speed: 180, torque: 500, l: 0, ...live });
  const arm = k.plate(beam(P, tip, w), { l: 2, m: o.m || 'steel' }), mag = k.magnet(tip[0], tip[1] - s / 4 + 0.05, s, { l: 0 }); k.pin(P, ch, arm); k.pin(tip, arm, mag);
  const A = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 3; j++) A.push([bx + bw * i / 12, by + bh * j / 3]); const Bs = []; for (let i = 2; i <= 9; i++) Bs.push([L * i / 10, 0]);
  const m = mount(A, Bs, Array.from({ length: 16 }, (_, i) => range[0] + (range[1] - range[0]) * i / 15).map(t => [q => q, q => add(P, turn(q, t)), P]), { arm: o.arm ?? 0.18 }); if (!m) throw new Error('no place for the lift cylinder');
  const cy = k.cyl(m.a, ch, add(P, turn(m.b, a0)), arm, { len: m.len, lever: 1, mode: 'live', out: 0.5, in: 0.5, force: 20000, l: 1, ...cyl }), ang = y => Math.asin((y + hang - P[1]) / L) / R, x = y => P[0] + L * Math.cos(ang(y) * R); // y: height of the face
  return { k, ch, arm, mag, cy, ang, lift: (c, y, opt) => c.len({ [cy.id]: M.dist(m.a, add(P, turn(m.b, ang(y)))) }, opt), to: (c, X, y, opt) => c.drive(ch, X - x(y) + ch.x, opt) };
};
export default {
  101: () => {
    const k = kit(), ch = k.cart(rect(2.9, 0.22, 2.6, 0.3), [[3.4, 0.3], [5, 0.3]], { speed: 200, torque: 500, wl: 0 }), m = k.magnet(5.55, 0.32, 0.4, { a: Math.PI / 2 }); k.weld([5.47, 0.32], ch, m);
    return { d: k.d, *run(c) { yield* c.drive(ch, ch.x + 4.9); yield* c.hold(3, 1, 0.5); yield* c.drive(ch, ch.x - 5.2, { max: 1 }); } };
  },
  102: () => {
    const b = boom({ P: [1.7, 1.3], L: 2.15, a0: 30, range: [-28, 32], s: 0.5, chassis: [[0.1, 0.25], [2.6, 0.25], [2.6, 0.42], [1.95, 0.6], [1.82, 1.42], [1.58, 1.42], [0.1, 1]], axles: [[0.45, 0.3], [2.25, 0.3]], mountBox: [1.9, 0.3, 0.65, 0.12] });
    return { d: b.k.d, *run(c) { yield* c.both(b.lift(c, 0.62), b.to(c, 5.9, 0.52)); yield* c.hold(3, 1, 0.1); yield* b.lift(c, 0.51); yield* c.wait(0.3); yield* b.lift(c, 1.95); yield* b.to(c, 8.45, 0.8); yield* b.lift(c, 0.65); } };
  },
  103: () => {
    const b = boom({ P: [1.7, 1.3], L: 2.15, a0: 25, range: [-46, 26], s: 0.8, chassis: [[0.1, 0.25], [2.6, 0.25], [2.6, 0.42], [1.95, 0.6], [1.82, 1.42], [1.58, 1.42], [0.1, 1]], axles: [[0.45, 0.3], [2.25, 0.3]], mountBox: [1.9, 0.3, 0.65, 0.12] });
    return { d: b.k.d, *run(c) { yield* c.both(b.lift(c, 0.45), b.to(c, 9.37, 0, { tol: 0.015, k: 0.8 })); yield* b.lift(c, 0.03, { rate: 0.4 }); yield* c.wait(0.9); yield* c.hold(3, 1, 0.3); yield* b.lift(c, 0.7); yield* b.to(c, 6, 0.7); yield* b.lift(c, 0.5); } };
  },
  104: () => {
    const k = kit(), y = 0.42, ch = k.plate([[1, y], [3.4, y], [3.4, 1.05], [3.28, 1.05], [3.24, 0.56], [1.16, 0.56], [1.12, 1.05], [1, 1.05]], { m: 'wood' }); for (const x of [1.4, 3]) k.wheel(ch, x, 0.3, 0.3, { lever: 0, speed: 200, torque: 400, l: 0 });
    const post = k.plate(rect(2.62, 0.46, 0.14, 1.5), { l: 2, m: 'wood' }), top = k.magnet(2.69, 1.95, 0.6, { a: Math.PI, l: 1, lever: 3 }); k.weld([2.69, 0.5], ch, post); k.weld([2.69, 1.9], post, top); void top;
    return { d: k.d, *run(c) { yield* c.drive(ch, ch.x + 0.81); yield* c.hold(3, 1, 0.3); yield* c.until(s => s.cargo(0).x > 11.4 || s.t > 9, 12); yield* c.hold(3, -1, 0.3); yield* c.wait(0.3); yield* c.drive(ch, 14.6, { max: 1 }); } };
  },
  105: () => {
    const k = kit(), P = [2.4, 1.9], m = k.magnet(0.62, 1.72, 0.4, { a: -Math.PI / 2, l: 1 }), arm = k.plate(beam([0.68, 1.72], P, 0.12, 0.06), { l: 2 }); k.weld([0.66, 1.72], arm, m); k.motor(P, null, arm, { lever: 0, speed: 330, torque: 1500 });
    const off = 95; return { d: k.d, *run(c) { yield* c.hold(3, 1, 0.3); yield* c.until(s => (s.levers[0] = 1, -s.part(arm.id).a / R > off), 5); c.s.levers[3] = -1; yield; } };
  },
  106: () => {
    const k = kit(), ch = k.cart([[1.2, 0.22], [4, 0.22], [4, 0.5], [2.95, 0.6], [1.2, 0.6]], [[1.6, 0.3], [3.6, 0.3]], { speed: 200, torque: 500, wl: 0 }), m = k.magnet(2.3, 0.68, 0.5, { a: Math.PI, l: 1, on: 1 }); k.weld([2.3, 0.59], ch, m);
    k.plate([[2.1, 0.82], [2.5, 0.82], [2.4, 1], [2.4, 2.8], [4.3, 2.8], [4.3, 2.88], [2.4, 3.1], [1.5, 3.1], [1.5, 2.6], [2.24, 2.6], [2.24, 1]], { l: 1 }); // a mast that only stands on the magnet
    return { d: k.d, *run(c) { yield* c.wait(0.4); yield* c.until(s => (s.levers[0] = 0.8, s.buttons[0]), 12); yield* c.hold(0, -0.8, 0.7); yield* c.wait(0.5); yield* c.hold(3, -1, 0.2); yield* c.until(s => (s.levers[0] = 1, s.cargo(0).x > 12.6), 15); } };
  },
  107: ({ try: o = {}, need = 6 } = {}) => { // o: other speeds and places to grab, for the harder versions
    const { xs = [6.75, 6.9, 6.6, 6.8], v = 1, grab = 0.95, s = 0.8 } = o;
    const b = boom({ P: [3, 1.1], L: 3, a0: 66, range: [-14, 68], s, chassis: [[0.3, 0.25], [4, 0.25], [4, 0.42], [3.3, 0.6], [3.12, 1.22], [2.88, 1.22], [2.6, 1.1], [0.3, 1.1]], axles: [[0.65, 0.3], [3.7, 0.3]], mountBox: [3.3, 0.3, 0.65, 0.2], live: { speed: 120 * v }, arm: 0.12, cyl: { force: 30000, out: Math.min(2, 0.5 * v), in: Math.min(2, 0.5 * v) } });
    return { d: b.k.d, *run(c) { for (const x of xs) { yield* c.both(b.lift(c, 1.6), b.to(c, x, 1, { max: 0.6, k: 1.5 })); yield* b.lift(c, grab, { rate: 0.5, t: 4 }); yield* c.hold(3, 1, 0.7 / v); yield* b.lift(c, 1.6); yield* b.to(c, 5.45, 1.6, { max: 0.7, k: 1.5 }); yield* b.lift(c, 0.8, { t: 6 }); yield* c.hold(3, -1, 0.6 / v); yield* c.wait(0.4 / v); if (c.s.got >= need) return; } } };
  },
  108: () => {
    const f = fork({ floor: 0, x0: 0, px: 0.9, py: 0.95, s: 0.35, L: 1.9, a0: -10, range: [-24, 34], d: 0, chassis: [[0.05, 0.22], [2.5, 0.22], [2.5, 0.42], [1.15, 0.6], [1, 1.42], [0.05, 1.42]], axles: [[0.45, 0.3], [2.15, 0.3]], mountBox: [1.2, 0.28, 1.2, 0.12], live: { speed: 160 }, shape: s => [[-0.07, -0.42], [0.32, -0.42], [0.32, -0.1], [0.07, 0], [0.07, s + 0.07], [-0.07, s + 0.07]] });
    const e = add([0.9, 0.95], pol(1.9, -10)), m = f.k.magnet(e[0] + 0.36, e[1] - 0.26, 0.5, { a: Math.PI / 2, l: 1, lever: 3 }); f.k.weld([e[0] + 0.28, e[1] - 0.26], f.car, m);
    const yOf = h => h + 0.26 - 0.06, X = (x, h) => x - 0.485 - f.tipX(yOf(h)); // h: height of the middle of the magnet
    return { d: f.k.d, *run(c) { const lift = (h, o) => f.lift(c, yOf(h), o); yield* c.both(lift(0.5), f.to(c, X(7.06, 0.5), { max: 0.8 })); yield* c.hold(3, 1, 0.3);
      const t0 = c.s.t; void t0; for (let h = 0.55; h <= 1.62; h += 0.05) yield* c.both(lift(h, { rate: 0.6, t: 1.5 }), f.to(c, X(7.06, h), { max: 0.5, t: 0.8 })); yield* c.hold(3, -1, 0.3); yield* f.to(c, X(6.7, 1.6)); yield* lift(0.34); yield* f.to(c, X(7.33, 0.34), { max: 0.5 }); yield* c.hold(3, 1, 0.4); yield* f.to(c, X(-0.7, 0.34), { t: 20 }); } };
  },
  109: ({ try: { speed = 60, wait = 0.4, rest = 0.3, L = 1.5 } = {} } = {}) => { // each magnet hangs from a pin just under its face, so it always looks up
    const k = kit(), y = 2.92, x = 3.85, bar = k.plate(beam([x - L, y], [x, y], 0.1), { l: 2 }), mk = (x, dir, on) => k.magnet(x, y - 0.08, 0.6, { a: Math.PI, l: 1, lever: 3, dir, on }), a = mk(x - L, -1, 0), b = mk(x, 1, 1);
    k.motor([x - L, y], a, bar, { lever: 0, speed, torque: 900, stop: 'coast' }); k.motor([x, y], b, bar, { lever: 1, speed, torque: 900, stop: 'coast' });
    return { d: k.d, *run(c) { yield* c.wait(wait); let sw = -1; for (let n = 0; n < 7 && !c.s.buttons[0]; n++) { const l = n % 2 ? 0 : 1, to = n % 2 ? b : a, x0 = c.x(to); yield* c.until(s => (s.levers[l] = -1, c.y(to) > y - 0.1 && c.x(to) > x0 + 1), 6); yield* c.hold(l, -0.3, rest * 2 / 3); yield* c.hold(3, sw, rest); sw = -sw; } } };
  },
  110: ({ try: { a = 1.9, b = 3.1 } = {} } = {}) => { // a, b: where the two hoists hang
    const k = kit(), top = k.magnet(2.5, 3.34, 0.6, { a: Math.PI, l: 1, mode: 'auto' }), bar = k.plate(rect(1.82, 3.18, 1.36, 0.12), { l: 2 }); k.weld([2.5, 3.24], top, bar);
    const hoist = (x, lever, l) => { const m = k.magnet(x, 1.75, 0.36, { l, mode: 'auto' }), c = k.cyl([x, 3.24], bar, [x, 1.79], m, { len: 1.44, lever, out: 0.8, in: 0.8, mode: 'live', l }); return { m, c }; }, R1 = hoist(b, 1, 0), R2 = hoist(a, 2, 0);
    const down = (r, y, o) => ({ [r.c.id]: 3.24 - y - 0.13, ...o }); // y: height of the magnet's face
    return { d: k.d, *run(c) { yield* c.until(s => s.cargo(0).x - c.x(R1.m) < 2.2); yield* c.len(down(R1, 0.54), { t: 3 }); yield* c.until(s => s.magnets[1].held.length, 4); yield* c.len(down(R1, 1.6), { t: 3 }); yield* c.until(s => s.cargo(1).x - c.x(R2.m) < 1.2); yield* c.len(down(R2, 0.94), { t: 3 }); yield* c.until(s => s.magnets[2].held.length, 4); yield* c.len(down(R2, 1.6), { t: 3 }); } };
  },
};

import { kit, rect, hull, disc, beam, M, frame, add, turn, mount, pol, fork, crane, R, hook, grab } from './kit.mjs';
const live = (speed = 200, torque = 400) => ({ lever: 0, speed, torque }), go = v => function* (c) { for (;;) { c.s.levers[0] = v; yield; } }, span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
// heavy tail, low front, a post for the two bars
const lifter = (o = {}) => { const { py = 0.75, s = 0.45, L = 1.5, tail = 0.1, nose = 2.2, px = 0.75, r = 0.3 } = o; return fork({ floor: 0, x0: 0, px, py, s, L, a0: -15, range: [-25, 35], d: 0.3, tine: 0.8, chassis: [[tail, 0.2], [nose, 0.2], [nose, 0.36], [px + 0.25, 0.42], [px + 0.1, py + s + 0.12], [px - 0.1, py + s + 0.12], [tail, 0.9]], axles: [[tail + r, r], [nose - r, r]], mountBox: [px + 0.15, 0.24, nose - px - 0.3, 0.14], ...o }); };
export default {
  31: () => { const f = lifter({ a0: -16 }); return { d: f.k.d, *run(c) { yield* f.lift(c, 0.82); yield* f.to(c, 3.2); yield* f.lift(c, 1.35); yield* f.to(c, 2.1); yield* f.lift(c, 0.55); yield* f.to(c, 7.6); } }; },
  32: () => { const f = lifter({ px: 0.45, nose: 1.9, py: 1.35, L: 2, a0: -30, range: [-32, 22], tine: 0.75 }); return { d: f.k.d, *run(c) { yield* f.lift(c, 1.03); const X = y => 5.77 - 0.44 - f.tipX(y); yield* f.to(c, X(1.03), { max: 0.5 }); yield* f.lift(c, 1.12); yield* f.lift(c, 2); yield* f.to(c, 3.46, { max: 0.5, t: 6 }); yield* f.lift(c, 1.8); } }; },
  33: () => {
    const f = lifter({ px: 0.4, nose: 1.7, py: 1.2, L: 2.2, a0: 4, range: [5, 32], shape: s => [[-0.07, -0.55], [0.17, -0.55], [0.17, -0.49], [0.07, -0.42], [0.07, 0.2], [0.98, 0.2], [0.98, 0.32], [0.07, 0.32], [0.07, s + 0.07], [-0.07, s + 0.07]] }), k = f.k, e = [f.car.x, f.car.y], o = add([0.4, 1.2], pol(2.2, 4)), q = (x, y) => add(o, [x, y]);
    const jaw = k.plate([[0.84, 0.62], [0.95, 0.62], [0.95, -0.5], [0.78, -0.55], [0.76, -0.49], [0.86, -0.42]].map(a => q(...a)), { l: 2 }); k.pin(q(0.9, 0.26), f.car, jaw); const g = k.cyl(q(0, 0.48), f.car, q(0.9, 0.56), jaw, { len: 0.85, lever: 2, mode: 'live', out: 0.2, force: 2000, l: 1 }); void e;
    const pin = y => f.angFor(y - 0.24), lift = (c, y) => f.lift(c, y - 0.24); return { d: k.d, *run(c) { yield* lift(c, 2.2); const X = y => 5.025 - 0.34 - (0.4 + 2.2 * Math.cos(pin(y) * R)); yield* f.to(c, X(1.45)); yield* lift(c, 1.46); yield* c.hold(2, 1, 1.6); yield* c.both(lift(c, 1.95), c.hold(2, 1, 2)); yield* f.to(c, 3.1, { max: 0.5, t: 5 }); } };
  },
  34: () => {
    const cr = { x: 3.3, y: 2.425, h: 0.45 }, g = grab(cr); return crane({ x: 0.1, L1: 2.05, L2: 1.95, piv: [0.35, 0.45], start: { w: [0.75, 0.42], a: 0 }, hang: true, back: 0.13, toolShape: () => hook(0.4, 0.07), body: { w: 2.3, h: 0.25, y: 0.05, r: 0.15, axles: [0.2, 2.1] },
      path: [{ w: [1.6, 1.4], a: 0 }, { w: [1.8, 2.75], a: 0 }, { w: [2.6, g[1]], a: 0 }, { w: g, a: 0 }, { w: add(g, [0, 0.25]), a: 0 }, { w: [2.2, 3.1], a: 0 }, { w: [1.6, 2.5], a: 0 }] });
  },
  35: () => {
    const k = kit(), y = 2.55, hub = k.plate(rect(2.8, y - 0.1, 0.4, 0.2)), jaw = m => { const p = k.plate([[-0.05, 0.05], [-0.25, 0.42], [-0.38, 0.38], [-0.24, 0], [-0.62, -0.7], [-0.52, -1.46], [-0.3, -1.46], [-0.3, -1.4], [-0.43, -1.36], [-0.5, -0.7], [-0.08, -0.06]].map(([a, b]) => [3 + m * a, y + b]), { l: 2 }); k.pin([3 - m * 0.13, y], hub, p); return p; }, a = jaw(1), b = jaw(-1);
    k.cyl([3, 3.6], null, [3, y], hub, { len: 1.05, lever: 1, mode: 'live' }); k.cyl([3 - 0.31, y + 0.38], a, [3 + 0.31, y + 0.38], b, { len: 0.6, lever: 2, mode: 'live', force: 1500, out: 0.2 }); return { d: k.d, *run(c) { yield* c.hold(1, 1, 2.3); yield* c.hold(2, 1, 2); yield* c.both(c.hold(1, -1, 5), c.hold(2, 1, 5)); } };
  },
  36: () => {
    const k = kit(), X = 5.2, ch = k.plate([[X - 0.7, 0.2], [X + 0.7, 0.2], [X + 0.7, 0.45], [X + 0.12, 0.6], [X + 0.1, 1.5], [X - 0.1, 1.5], [X - 0.12, 0.6], [X - 0.7, 0.45]]); for (const s of [-0.42, 0.42]) k.wheel(ch, X + s, 0.28, 0.28, live(170));
    const P = [X, 1.4], bed = k.plate([[-1.38, 0.1], [-0.3, 0], [0.3, 0], [1.38, 0.1], [1.38, 0.2], [0.05, 0.1], [0.05, 0.4], [-0.05, 0.4], [-0.05, 0.1], [-1.38, 0.2]].map(q => add(q, P)), { l: 2, m: 'wood' }); k.pin(add(P, [0, 0.03]), ch, bed);
    const p = add(P, [0, 0.03]), m = mount(span(0.2, 0.65, 6).flatMap(x => span(0.25, 0.4, 3).map(y => [X + x, y])), span(0.35, 0.9, 8).map(x => [x, 0]), span(-37, 37, 13).map(t => [q => q, q => add(p, turn(q, t)), p]), { arm: 0.2 }); k.cyl(m.a, ch, add(p, m.b), bed, { len: m.len, lever: 1, mode: 'live', out: 0.3, in: 0.3 }); const Lt = t => M.dist(m.a, add(p, turn(m.b, t))), id = k.d.cyls[0].id;
    return { d: k.d, *run(c) { yield* c.wait(1); yield* c.drive(ch, 2.06 + ch.x - X, { max: 0.7 }); yield* c.len({ [id]: Lt(36) }); yield* c.wait(1.2); yield* c.len({ [id]: Lt(0) }); yield* c.drive(ch, 8.34 + ch.x - X, { max: 0.7 }); yield* c.len({ [id]: Lt(-36) }); } };
  },
  37: () => {
    const f = lifter({ px: 0.4, nose: 1.9, py: 0.8, L: 1.8, a0: -14, range: [-20, 12], tine: 0.72 }), at = (x, y) => x - 0.44 - f.tipX(y); return { d: f.k.d, max: 120, *run(c) {
      const take = function* (x) { yield* f.lift(c, 0.1); yield* f.to(c, at(x, 0.1), { max: 0.6 }); yield* f.lift(c, 0.2, { rate: 0.4 }); }, put = function* (x) { yield* f.lift(c, 0.9, { rate: 0.7 }); yield* f.to(c, at(x, 0.8), { max: 0.5 }); yield* f.lift(c, 0.72, { rate: 0.4 }); yield* f.to(c, at(x, 0.72) - 0.95, { max: 0.5 }); };
      yield* take(4.6); yield* put(6); yield* take(6); yield* put(7.4); yield* take(7.4); yield* f.to(c, at(9.1, 0.2), { max: 0.5 }); yield* f.lift(c, 0.1); } };
  },
  38: () => { const f = lifter({ px: 0.9, nose: 2, py: 0.95, L: 1.8, a0: -16, range: [-26, 30], tine: 0.72, chassis: [[0.1, 0.2], [2, 0.2], [2, 0.36], [1.15, 0.42], [1, 1.52], [0.1, 1.52]] }), at = (x, y) => x - 0.44 - f.tipX(y); return { d: f.k.d, *run(c) { yield* f.lift(c, 0.1); yield* f.to(c, at(4.8, 0.1), { max: 0.6 }); yield* f.lift(c, 0.2); yield* f.lift(c, 1.52); yield* f.to(c, 3.95, { max: 0.5, t: 8 }); yield* f.lift(c, 1.3); } }; },
  39: () => {
    const k = kit(), T = [3.3, 3.3], E = [0.55, 1.95], tw = k.plate([[2.1, 0.05], [3.45, 0.05], [3.45, 3.4], [3.15, 3.4], [3.05, 0.6], [2.1, 0.3]]); k.pin([2.2, 0.15], null, tw); k.pin([3.3, 0.15], null, tw); const arm = k.plate(beam(T, E, 0.14), { l: 2, m: 'wood' }); k.motor(T, tw, arm, { lever: 1, speed: 30, torque: 1500 });
    const b = k.plate([[-0.45, -0.85], [0.45, -0.85], [0.45, -0.45], [0.4, -0.45], [0.36, -0.78], [-0.36, -0.78], [-0.4, -0.05], [-0.05, 0.02], [0.05, 0.02], [0.05, 0.1], [-0.05, 0.1], [-0.45, 0.02]].map(q => add(E, q)), { l: 1, m: 'wood' }); k.pin(add(E, [0, 0.06]), arm, b); return { d: k.d, *run(c) { yield* c.wait(1.5); yield* c.hold(1, 1, 7.6); } };
  },
  40: () => { const k = kit(), p = k.plate([[0.3, 1.1], [2.95, 1.1], [2.95, 1.3], [2, 1.7], [0.3, 1.7]]); k.wheel(p, 0.7, 1.2, 0.3, live(100)); k.wheel(p, 1.9, 1.2, 0.3, live(100)); return { d: k.d, *run(c) { yield* c.drive(p, 6.66 - 2.95 + p.x, { max: 0.7 }); } }; },
};

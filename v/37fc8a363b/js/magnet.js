// The electromagnet in the running world: what it pulls, when it takes hold and when it has to let go.
// One face pulls (the edge between the first two corners). Whatever touches it is held firmly until the magnet is switched off or the load gets too big.
// Only + - * / and square roots in here, so every device works out exactly the same numbers.
import { magnetSize, magnetForce } from './model.js';
const SPOTS = [-0.4, -0.2, 0, 0.2, 0.4], PULL = 40, REST = 60, SMOOTH = 0.06, PEAK = 1.5, CALM = 3; // places on the face that pull; the hardest a loose thing is accelerated (m/s2); steps before it tries again after losing its load; how quickly the load meter follows, the most a single knock counts; how fast a dangling magnet and its load stop swinging
const near = (P, x, y) => { let best = 1e9, bx = 0, by = 0, hit = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[j], ux = P[i][0] - ax, uy = P[i][1] - ay, l = ux * ux + uy * uy; let t = l ? ((x - ax) * ux + (y - ay) * uy) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax + ux * t, qy = ay + uy * t, d = (x - qx) * (x - qx) + (y - qy) * (y - qy); if (d < best) { best = d; bx = qx; by = qy; } if (P[i][1] > y !== ay > y && x < (ax - P[i][0]) * (y - P[i][1]) / (ay - P[i][1]) + P[i][0]) hit = !hit; } return [bx, by, hit ? 0 : Math.sqrt(best)]; }; // nearest point of an outline, and how far off it is (0 inside)

// list: [{ p: the part, b: its body, x, y, ux, uy: middle of the face and the way along it, in the body's own frame, not: bodies it leaves alone, alone: nothing is welded to it }]
// steel: [{ b, layer (null: any), shapes: [{ pts } or { r, x, y }] in the body's own frame, out(): is it in the level yet }]
export function createMagnets(B, world, list, steel, read) {
  const S = B.b2Scratch_GetPointer(), heft = b => b.type === 'b2_dynamicBody' ? B.b2Body_GetMass(b.id) : 1e9;
  for (const t of steel) { t.R = 0; for (const s of t.shapes) for (const [x, y] of s.pts || [[s.x + s.r, s.y], [s.x - s.r, s.y], [s.x, s.y + s.r], [s.x, s.y - s.r]]) t.R = Math.max(t.R, Math.sqrt(x * x + y * y)); t.R += 0.05; }
  const mags = list.map(m => { const s = magnetSize(m.p); return { ...m, s, F: magnetForce(s), on: m.p.mode === 'auto' || !!m.p.on, held: [], load: 0, drops: 0, idle: new Map(), touch: new Map(), can: steel.filter(t => t.b !== m.b && !m.not.has(t.b) && (t.layer == null || t.layer === m.p.l)) }; });
  const calm = (b, v) => { if (b.type === 'b2_dynamicBody') B.b2Body_SetAngularDamping(b.id, v); }; for (const m of mags) if (m.alone) calm(m.b, CALM);
  const letGo = (m, h) => { B.b2DestroyJoint(h.id); if (m.alone) calm(h.t.b, 0); m.held.splice(m.held.indexOf(h), 1); };
  const hold = (m, t, [x, y, c, s], [u, v, d, e], wx, wy) => { // welded where it is, with the joint in the middle of the face
    const def = B.b2DefaultWeldJointDef(), base = def.base, junk = [def]; base.bodyIdA = m.b.id; base.bodyIdB = t.b.id; for (const [k, X, Y, C, Z] of [['localFrameA', x, y, c, s], ['localFrameB', u, v, d, e]]) { const f = new B.b2Transform(), q = new B.b2Rot(), p = new B.b2Vec2((wx - X) * C + (wy - Y) * Z, (wy - Y) * C - (wx - X) * Z); q.c = C; q.s = -Z; f.p = p; f.q = q; base[k] = f; junk.push(f, q, p); }
    base.collideConnected = heft(t.b) === 1e9; m.held.push({ t, id: B.b2CreateWeldJoint(world, def), load: 0 }); if (m.alone) calm(t.b, CALM); for (const o of junk) o.delete?.();
  };
  return {
    list: mags,
    switch(levers) { for (const m of mags) { if (m.p.mode === 'auto') continue; const v = levers[m.p.lever] * m.p.dir; if (v > 0.3) m.on = true; else if (v < -0.3) m.on = false; } }, // stays as it is while the lever is in the middle
    drop(b) { for (const m of mags) for (const h of [...m.held]) if (h.t.b === b) letGo(m, h); },
    pull() {
      for (const m of mags) {
        if (!m.on) { for (const h of [...m.held]) letGo(m, h); m.load = 0; m.touch.clear(); m.idle.clear(); continue; }
        const T = read(m.b), [x, y, c, s] = T, fx = x + m.x * c - m.y * s, fy = y + m.x * s + m.y * c, ux = m.ux * c - m.uy * s, uy = m.ux * s + m.uy * c, nx = uy, ny = -ux, far = m.s, k = 0.2 * m.s, got = new Map(); // n: the way the face looks
        const seen = []; for (const t of m.can) { if (t.out && !t.out()) continue; const at = read(t.b), dx = at[0] - fx, dy = at[1] - fy, r = t.R + far + m.s; if (dx * dx + dy * dy < r * r) seen.push([t, at]); }
        for (const o of SPOTS) {
          const px = fx + ux * o * m.s, py = fy + uy * o * m.s; let best = null;
          for (const [t, at] of seen) { const lx = (px - at[0]) * at[2] + (py - at[1]) * at[3], ly = (py - at[1]) * at[2] - (px - at[0]) * at[3]; for (const q of t.shapes) { let a; if (q.r) { const ex = lx - q.x, ey = ly - q.y, l = Math.sqrt(ex * ex + ey * ey) || 1e-9, w = Math.min(1, q.r / l); a = [q.x + ex * w, q.y + ey * w, Math.max(0, l - q.r)]; } else a = near(q.pts, lx, ly); if (a[2] < far && (!best || a[2] < best.d)) best = { t, at, d: a[2], x: at[0] + a[0] * at[2] - a[1] * at[3], y: at[1] + a[0] * at[3] + a[1] * at[2] }; } }
          if (!best || m.idle.has(best.t)) continue; let dx = px - best.x, dy = py - best.y; if (best.d < 0.005) { dx = -nx; dy = -ny; } else { dx /= best.d; dy /= best.d; } const face = -(dx * nx + dy * ny); if (face < 0.3) continue; // only what is in front of the face
          const f = m.F / 5 * face / ((1 + best.d / k) * (1 + best.d / k)); let g = got.get(best.t); if (!g) got.set(best.t, g = { at: best.at, sum: 0, list: [], min: 9, max: 0 }); g.sum += f; g.list.push([f, dx, dy, best.x, best.y, px, py]); g.min = Math.min(g.min, best.d); g.max = Math.max(g.max, best.d);
        }
        for (const [t, n] of m.idle) if (n <= 1) m.idle.delete(t); else m.idle.set(t, n - 1);
        for (const t of m.touch.keys()) if (!got.has(t)) m.touch.delete(t);
        for (const [t, g] of got) {
          if (m.held.some(h => h.t === t)) continue; const n = g.min < 0.012 ? (m.touch.get(t) || 0) + 1 : 0; m.touch.set(t, n);
          if (n && (g.max < 0.02 || n > 15)) { hold(m, t, T, g.at, fx, fy); m.touch.delete(t); continue; } // flat against it, or touching for an eighth of a second
          const most = PULL * Math.min(heft(t.b), heft(m.b) * 4), by = g.sum > most ? most / g.sum : 1; for (const [f, dx, dy, ax, ay, bx, cy] of g.list) { const X = f * by * dx, Y = f * by * dy; if (t.b.type === 'b2_dynamicBody') B.b2Body_ApplyForceXY(t.b.id, X, Y, ax, ay, true); if (m.b.type === 'b2_dynamicBody') B.b2Body_ApplyForceXY(m.b.id, -X, -Y, bx, cy, true); }
        }
      }
    },
    weigh() { // after a step: how hard the load tugs at the face, a pull off-centre counts double like a pry bar
      for (const m of mags) { if (!m.held.length) { m.load = 0; continue; } let sum = 0, top = null; for (const h of m.held) { B.b2Joint_GetConstraintForceInto(h.id, S); const f = new Float64Array(B.HEAPU8.buffer, S, 2), now = Math.min(PEAK, (Math.sqrt(f[0] * f[0] + f[1] * f[1]) + 2 * Math.abs(B.b2Joint_GetConstraintTorque(h.id)) / m.s) / m.F); h.load += (now - h.load) * SMOOTH; sum += h.load; if (!top || h.load > top.load) top = h; }
        m.load = sum; if (sum > 1) { m.idle.set(top.t, REST); m.drops++; letGo(m, top); } }
    },
  };
}

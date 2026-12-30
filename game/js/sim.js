// The running world: turns a level plus a machine into Box2D bodies and steps it.
import { MATS, convexPieces, ccw, toWorld, endPos, weldGroups, dist, edgeDist, reach, inside, area2, isMagnet, isSteel, magnetSize, holds, pinStops } from './model.js';
import { createMagnets } from './magnet.js';
import { cargoShapes, propShapes } from './shapes.js';
export const HZ = 120, SUB = 4, HOLD = 0.5; // cargo must sit in the zone this long
const TERRAIN = 1, CARGO = 2, LAYER = [4, 8, 16], ALL = 0xffff, DEG = Math.PI / 180;
export const WHY = { fell: 'The cargo fell out of the level.', broke: 'The cargo hit something too hard and broke.', tipped: 'The cargo tipped over too far.', stack: 'The stack fell over.', time: 'Out of time.' };

// Where a moving piece of the level is at time t: 0 = where it is drawn while building, 1 = fully moved.
const wave = (m, t) => {
  if (m.k === 'cycle') return (1 - Math.cos(2 * Math.PI * (t / m.period + (m.phase || 0)))) / 2;
  const u = (t / m.period + (m.phase || 0)) % 1; return u < 0.55 ? 0 : u < 0.6 ? (u - 0.55) / 0.05 : u < 0.72 ? 1 : 1 - (u - 0.72) / 0.28; // press: waits, slams, rests, lifts
};

export function createSim(B, level, design) {
  const trash = [], keep = o => { trash.push(o); return o; }, V = (x, y) => keep(new B.b2Vec2(x, y)), g0 = -(level.gravity ?? 9.8);
  const wd = keep(B.b2DefaultWorldDef()); wd.gravity = V(0, g0); wd.enableSleep = false;
  const world = B.b2CreateWorld(wd); B.b2World_EnableProfiling?.(world, false);
  const body = (type, x = 0, y = 0, a = 0) => { const d = keep(B.b2DefaultBodyDef()); d.type = B.b2BodyType[type]; d.position = V(x, y); d.rotation = keep(B.b2MakeRot(a)); return { id: B.b2CreateBody(world, d), x, y, a, c0: Math.cos(a), s0: Math.sin(a), type }; };
  const shapeDef = (density, friction, cat, mask, roll = 0, belt = 0) => { const s = keep(B.b2DefaultShapeDef()); s.density = density; const m = s.material; m.friction = friction; m.rollingResistance = roll; m.restitution = 0; if (belt) m.tangentSpeed = belt; s.filter.categoryBits = cat; s.filter.maskBits = mask; return s; };
  const poly = (b, def, pts) => { const h = keep(B.b2ComputeHull(pts.map(([x, y]) => V(x - b.x, y - b.y)))); if (h.count >= 3) B.b2CreatePolygonShape(b.id, def, keep(B.b2MakePolygon(h, 0))); };
  const disc = (b, def, x, y, r) => { const c = keep(new B.b2Circle()); c.center = V(x - b.x, y - b.y); c.radius = r; B.b2CreateCircleShape(b.id, def, c); };
  const solidArea = s => s.r ? Math.PI * s.r * s.r : Math.abs(area2(s.pts)) / 2;
  const addShapes = (b, shapes, mass, friction, cat, roll) => { // add-ons share a tenth of the weight
    const main = shapes.filter(s => !s.light).reduce((t, s) => t + solidArea(s), 0), def = shapeDef(mass / main, friction, cat, ALL, roll), light = shapeDef(mass / main * 0.12, 0.8, cat, ALL), legs = shapeDef(mass / main * 0.12, 0.8, cat, TERRAIN | CARGO);
    for (const s of shapes) if (s.r) disc(b, def, b.x, b.y, s.r); else for (const c of convexPieces(s.pts)) poly(b, s.behind ? legs : s.light ? light : def, c.map(([x, y]) => [x + b.x, y + b.y]));
  };

  // ---- level ----
  const ground = body('b2_staticBody');
  for (const s of level.solids) {
    const cd = keep(B.b2DefaultChainDef()); cd.SetPoints(ccw(s.pts).map(([x, y]) => ({ x, y }))); cd.isLoop = true; cd.filter.categoryBits = TERRAIN; cd.filter.maskBits = ALL;
    const top = q => { const m = keep(B.b2DefaultSurfaceMaterial()); m.friction = q.friction ?? 0.8; if (q.belt) m.tangentSpeed = q.belt; return m; }, n = s.pts.length, turned = ccw(s.pts)[0] !== s.pts[0]; cd.SetMaterials(s.edges ? s.edges.map((_, i) => top(s.edges[turned ? (2 * n - 2 - i) % n : i])) : [top(s)]); // edges: a surface for each stretch, from its corner to the next
    B.b2CreateChain(ground.id, cd);
  }
  const movers = (level.movers || []).map(m => { const o = m.at || [0, 0], b = body('b2_kinematicBody', ...o), def = shapeDef(1, m.friction ?? 0.8, TERRAIN, ALL, 0, m.belt); for (const c of convexPieces(m.pts)) poly(b, def, c); return { m, b, f: 0 }; });
  const props = (level.props || []).map(p => { const b = body('b2_dynamicBody', p.x, p.y, p.a || 0); addShapes(b, propShapes(p), p.mass, p.friction ?? 0.6, p.rope ? 0 : TERRAIN, p.k === 'ball' ? 0.01 : 0); if (p.t) B.b2Body_Disable(b.id); return b; });
  const decks = (level.decks || []).map(o => { const b = body('b2_staticBody', o.x + o.w / 2, o.y - o.h / 2); poly(b, shapeDef(12, 0.8, TERRAIN, ALL), [[o.x, o.y - o.h], [o.x + o.w, o.y - o.h], [o.x + o.w, o.y], [o.x, o.y]]); return { o, b, over: 0, load: 0, down: false }; }); // bridges that give way under too much weight
  const cargo = level.cargo.map(c => { const b = body('b2_dynamicBody', c.x, c.y, c.a || 0); addShapes(b, cargoShapes(c), c.mass, c.friction ?? 0.3, CARGO, c.k === 'ball' ? 0.004 : 0); return b; });

  // ---- machine ---- welded parts share one body
  const grp = weldGroups(design), groups = new Map([[0, ground]]), partBody = new Map();
  for (const p of design.parts) {
    const g = grp.get(p.id); if (!groups.has(g)) groups.set(g, body('b2_dynamicBody', p.x, p.y)); const b = groups.get(g), m = MATS[p.m], def = shapeDef(m.density, m.friction, LAYER[p.l], TERRAIN | CARGO | LAYER[p.l], p.k === 'w' ? 0.01 : 0);
    if (p.k === 'w') disc(b, def, p.x, p.y, p.r); else for (const c of convexPieces(p.pts)) poly(b, def, c.map(q => toWorld(p, q)));
    partBody.set(p.id, { b, dx: p.x - b.x, dy: p.y - b.y, a: p.a });
  }
  // Machine bodies that start clear of the ground keep hitting it even when pinned to a bolt, so a bridge rests on the far bank.
  const clear = new Set([...groups.values()]); clear.delete(ground);
  for (const p of design.parts) { const b = partBody.get(p.id).b, bites = p.k === 'w' ? q => inside(q, [p.x, p.y]) || edgeDist(q, [p.x, p.y]) < p.r - 0.01 : q => { const w = p.pts.map(a => toWorld(p, a)); return w.some(a => inside(q, a) && edgeDist(q, a) > 0.01) || q.some(a => inside(w, a) && edgeDist(w, a) > 0.01); }; if (level.solids.some(s => bites(s.pts))) clear.delete(b); }
  // joint frames: the same world point p on body a and q on body b; ang tilts both frames (for sliders)
  const frames = (def, a, b, p, q, ang = 0) => { const base = def.base; base.bodyIdA = a.id; base.bodyIdB = b.id; for (const [k, w, o] of [['localFrameA', a, p], ['localFrameB', b, q]]) { const t = keep(new B.b2Transform()), dx = o[0] - w.x, dy = o[1] - w.y; t.p = V(dx * w.c0 + dy * w.s0, dy * w.c0 - dx * w.s0); t.q = keep(B.b2MakeRot(ang - w.a)); base[k] = t; } return def; };
  const hinge = (a, b, q, torque, touch) => { const def = frames(keep(B.b2DefaultRevoluteJointDef()), a, b, q, q); def.base.collideConnected = !!touch; def.enableMotor = true; def.maxMotorTorque = torque; return B.b2CreateRevoluteJoint(world, def); };
  for (const l of level.links || []) { // things in the level that are joined together or to the ground
    const a = l.a == null ? ground : props[l.a], b = props[l.b]; if (!l.slide) { hinge(a, b, l.at, l.drag ?? 0.05, l.touch); continue; }
    const def = frames(keep(B.b2DefaultPrismaticJointDef()), a, b, l.at, l.at, l.slide.dir * DEG); def.enableLimit = true; def.lowerTranslation = l.slide.lo; def.upperTranslation = l.slide.hi; def.enableMotor = true; def.maxMotorForce = l.slide.hold; def.motorSpeed = 0; if (l.slide.spring) { def.enableSpring = true; def.hertz = l.slide.spring; def.dampingRatio = 0.7; } B.b2CreatePrismaticJoint(world, def);
  }
  const drives = [], weak = level.breaks ? [] : null, frail = (id, j, ends) => weak?.push({ id, j, holds: holds(design, ends), load: 0, peak: 0 }); // weak: joints that tear out when the load gets too big, only on the Long Haul
  const stops = pinStops(design), limits = []; // angles where pinned parts on the same layer meet. The joint counts from the middle, so that it never has to turn more than half way round.
  const limit = (def, s, a) => { const mid = (s.lo + s.hi) / 2 * DEG, h = Math.min((s.hi - s.lo) / 2, 178) * DEG, t = keep(new B.b2Transform()); t.p = def.base.localFrameA.p; t.q = keep(B.b2MakeRot(mid - a.a)); def.base.localFrameA = t; def.enableLimit = true; def.lowerAngle = -h; def.upperAngle = h; return h; };
  for (const j of design.joints) {
    if (j.k === 'weld') continue; const at = j.at.map(e => ({ b: groups.get(grp.get(e.p)), q: endPos(design, e) })), seen = [at[0].b];
    for (const [i, e] of at.entries()) {
      if (seen.includes(e.b)) continue; const def = frames(keep(B.b2DefaultRevoluteJointDef()), at[0].b, e.b, at[0].q, e.q); if (at[0].b === ground || e.b === ground) def.base.collideConnected = clear.has(at[0].b === ground ? e.b : at[0].b); def.enableMotor = true; def.maxMotorTorque = j.k === 'motor' ? j.torque : 0.15; // a touch of friction in plain pins
      const stop = stops.find(s => s.j === j && s.m === 0 && s.n === i), h = stop && !def.base.collideConnected && limit(def, stop, at[0].b), id = B.b2CreateRevoluteJoint(world, def); if (h) limits.push([id, h, j]); frail(id, j, j.at); if (j.k === 'motor') drives.push({ j, set: v => { if (sim.gone.has(j.id)) return; B.b2RevoluteJoint_EnableMotor(id, v !== 0 || j.stop !== 'coast'); B.b2RevoluteJoint_SetTargetMotorSpeed(id, -v * j.speed * DEG); } });
      for (const s of seen.slice(1)) {
        const stop = stops.find(x => x.j === j && x.n === i && x.m > 0 && at[x.m].b === s); if (stop) { const def = frames(keep(B.b2DefaultRevoluteJointDef()), s, e.b, at[stop.m].q, e.q), h = limit(def, stop, s), id = B.b2CreateRevoluteJoint(world, def); frail(id, j, j.at); limits.push([id, h, j]); continue; }
        const f = keep(B.b2DefaultFilterJointDef()); f.base.bodyIdA = s.id; f.base.bodyIdB = e.b.id; B.b2CreateFilterJoint(world, f);
      } seen.push(e.b);
    }
  }
  for (const c of design.cyls) {
    const a = groups.get(grp.get(c.a.p)), b = groups.get(grp.get(c.b.p)); if (a === b) continue; const p = endPos(design, c.a), q = endPos(design, c.b), L = dist(p, q), top = reach(c);
    const def = frames(keep(B.b2DefaultDistanceJointDef()), a, b, p, q); def.length = L; def.enableSpring = true; def.hertz = 0; def.enableLimit = true; def.minLength = Math.min(c.len, L); def.maxLength = Math.max(top, L); def.enableMotor = true; def.maxMotorForce = c.force; def.motorSpeed = 0; def.base.collideConnected = true;
    const id = B.b2CreateDistanceJoint(world, def), len = () => sim.gone.has(c.id) ? c.len : B.b2DistanceJoint_GetCurrentLength(id); frail(id, c, [c.a, c.b]);
    drives.push({ j: c, len, id: c.id, ends: [[a, p], [b, q]], load: () => sim.gone.has(c.id) ? 0 : Math.abs(B.b2DistanceJoint_GetCurrentMotorForce(id)) / c.force, set: v => { if (sim.gone.has(c.id)) return; const l = v && len(); B.b2DistanceJoint_SetTargetMotorSpeed(id, v > 0 ? (l < top ? v * c.out : 0) : v < 0 ? (l > c.len ? v * c.in : 0) : 0); } });
  }
  for (const o of trash.reverse()) o.delete?.();
  const S = B.b2Scratch_GetPointer(), F = n => new Float64Array(B.HEAPU8.buffer, S, n), read = b => { B.b2Body_GetTransformInto(b.id, S); const f = F(4); return [f[0], f[1], f[2], f[3]]; };

  // ---- magnets ---- they pull steel parts on their own layer, and everything in the level that is made of steel
  const local = (b, [x, y]) => [(x - b.x) * b.c0 + (y - b.y) * b.s0, (y - b.y) * b.c0 - (x - b.x) * b.s0], own = design.parts.filter(isMagnet), isMetal = o => o.metal ?? o.look === 'steel', flat = list => list.map(s => s.r ? { r: s.r, x: 0, y: 0 } : { pts: s.pts });
  const magnets = own.length ? createMagnets(B, world, own.map(p => { const b = partBody.get(p.id).b, [u, v] = p.pts.slice(0, 2).map(q => local(b, toWorld(p, q))), s = magnetSize(p), not = new Set(); for (const j of design.joints) if (j.k !== 'weld') { const at = j.at.map(e => groups.get(grp.get(e.p))); if (at.includes(b)) for (const o of at) not.add(o); } return { p, b, x: (u[0] + v[0]) / 2, y: (u[1] + v[1]) / 2, ux: (v[0] - u[0]) / s, uy: (v[1] - u[1]) / s, not, alone: design.parts.every(q => q === p || partBody.get(q.id).b !== b) }; }), [
    ...design.parts.filter(isSteel).map(p => { const b = partBody.get(p.id).b; return { b, layer: p.l, shapes: [p.k === 'w' ? { r: p.r, x: p.x - b.x, y: p.y - b.y } : { pts: p.pts.map(q => local(b, toWorld(p, q))) }] }; }),
    ...level.cargo.flatMap((c, i) => isMetal(c) ? [{ b: cargo[i], shapes: flat(cargoShapes(c)) }] : []), ...(level.props || []).flatMap((p, i) => isMetal(p) && !p.rope ? [{ b: props[i], shapes: flat(propShapes(p)), out: () => sim.out(i) }] : []),
    ...level.solids.flatMap(q => q.metal ? [{ b: ground, shapes: [{ pts: q.pts }] }] : []), ...movers.flatMap(o => o.m.metal ? [{ b: o.b, shapes: [{ pts: o.m.pts.map(q => local(o.b, q)) }] }] : []),
  ], read) : null;

  // ---- reading the world ----
  const pose = b => { const [x, y, c, s] = read(b); return { x, y, a: Math.atan2(s, c) }; };
  const partHulls = new Map(design.parts.filter(p => p.k === 'p').map(p => [p.id, convexPieces(p.pts)])), cargoHulls = level.cargo.map(c => cargoShapes(c)), propHulls = (level.props || []).map(p => propShapes(p));
  // does any part, cargo or loose thing reach into this rectangle?
  const meets = ([x, y, w, h], p, shapes) => shapes.some(s => { if (s.r) return Math.hypot(Math.max(x - p.x, 0, p.x - x - w), Math.max(y - p.y, 0, p.y - y - h)) < s.r; const q = s.pts.map(a => toWorld(p, a)), xs = q.map(a => a[0]), ys = q.map(a => a[1]); if (Math.min(...xs) > x + w || Math.max(...xs) < x || Math.min(...ys) > y + h || Math.max(...ys) < y) return false;
    const c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cut = (P, Q) => P.some((a, i) => { const b = P[(i + 1) % P.length], n = [b[1] - a[1], a[0] - b[0]]; return Q.every(z => (z[0] - a[0]) * n[0] + (z[1] - a[1]) * n[1] > 1e-6); }); return !cut(ccw(q), c) && !cut(c, q); });
  const near = (rect, p, r) => p.x > rect[0] - r && p.x < rect[0] + rect[2] + r && p.y > rect[1] - r && p.y < rect[1] + rect[3] + r;
  const partSize = new Map(design.parts.map(p => [p.id, p.k === 'w' ? p.r : Math.max(...p.pts.map(q => Math.hypot(...q)))]));
  const occupied = rect => design.parts.some(p => { const w = sim.part(p.id); return near(rect, w, partSize.get(p.id)) && meets(rect, w, p.k === 'w' ? [{ r: p.r }] : partHulls.get(p.id).map(pts => ({ pts }))); }) || cargo.some((b, i) => meets(rect, pose(b), cargoHulls[i])) || props.some((b, i) => !level.props[i].still && meets(rect, pose(b), propHulls[i]));

  // Notice when a cylinder shoves the machine away instead of the cargo: the end against the cargo stays, the other end goes.
  const where = ([b, q]) => { const [x, y, c, s] = read(b), dx = q[0] - b.x, dy = q[1] - b.y, r = [dx * b.c0 + dy * b.s0, dy * b.c0 - dx * b.s0]; return [x + r[0] * c - r[1] * s, y + r[0] * s + r[1] * c]; };
  const heft = b => B.b2Body_GetMass(b.id), gap = (A, a, D, b) => A.r && D.r ? dist([a.x, a.y], [b.x, b.y]) - A.r - D.r : A.r || D.r ? (([r, c, P, p]) => { const o = P.pts.map(q => toWorld(p, q)), z = [c.x, c.y]; return inside(o, z) ? 0 : edgeDist(o, z) - r; })(A.r ? [A.r, a, D, b] : [D.r, b, A, a]) : (([P, Q]) => Math.min(...P.map(q => edgeDist(Q, q)), ...Q.map(q => edgeDist(P, q))))([A.pts.map(q => toWorld(a, q)), D.pts.map(q => toWorld(b, q))]);
  const touching = b => design.parts.some(p => partBody.get(p.id).b === b && cargo.some((c, i) => cargoHulls[i].some(s => gap(s, pose(c), p.k === 'w' ? { r: p.r } : { pts: p.pts }, sim.part(p.id)) < 0.05)));
  const watch = () => {
    const busy = drives.filter(d => d.v); for (const d of drives) if (d.len) {
      if (busy.length !== 1 || busy[0] !== d) { d.from = null; continue; } // only judge one cylinder working on its own
      const now = { len: d.len(), e: d.ends.map(where), c: cargo.map(b => { const k = pose(b); return [k.x, k.y]; }) }; if (!d.from) { d.from = now; continue; } if (Math.abs(now.len - d.from.len) < 0.2) continue;
      const back = now.e.map((q, i) => Math.abs(q[0] - d.from.e[i][0])), cargoMoved = Math.max(0, ...now.c.map((q, n) => dist(q, d.from.c[n]))); if (cargo.length && d.ends.some(([b], i) => { const o = d.ends[1 - i][0]; return o !== ground && b !== ground && back[1 - i] > 0.09 && back[1 - i] > back[i] && cargoMoved < back[1 - i] && (touching(b) || heft(o) > heft(b)); })) sim.slid = true; d.from = now;
    }
  };

  // ---- winning and losing ----
  const inRect = ([x, y], [gx, gy, w, h]) => x > gx && x < gx + w && y > gy && y < gy + h, need = level.need ?? level.cargo.length, win = level.win || [];
  // fit: the whole outline has to be inside, not just the middle
  const fits = (i, [x, y, w, h]) => { const p = pose(cargo[i]), e = 0.005, ok = (a, b, r) => a - r > x - e && a + r < x + w + e && b - r > y - e && b + r < y + h + e; return cargoHulls[i].every(s => s.r ? ok(p.x, p.y, s.r) : s.pts.every(q => ok(...toWorld(p, q), 0))); };
  const delivered = () => cargo.reduce((n, b, i) => { const p = read(b), g = level.cargo[i].g, ok = r => inRect(p, r) && (!level.fit || fits(i, r)); const y = g == null ? level.goals.some(ok) : ok(level.goals[g]); if (level.fit && !y && level.goals.some(r => inRect(p, r))) sim.half = true; return n + y; }, 0); // half: in the box, but not all of it
  const turned = new Map(win.filter(w => w.k === 'turn').map(w => [w, { last: 0, sum: 0 }]));
  const met = w => w.k === 'buttons' ? sim.buttons.every(Boolean) : w.k === 'turn' ? Math.abs(turned.get(w).sum) >= w.deg * DEG : w.k === 'level' ? Math.abs(pose(props[w.prop]).a) < w.deg * DEG : props.every((b, i) => !level.props[i].mark || read(b)[1] < w.y); // 'below': every marked thing is under the line
  const speeds = cargo.map(() => []), velocity = b => { B.b2Body_GetLinearVelocityInto(b.id, S); const f = F(2); return [f[0], f[1]]; };
  const knocks = level.cargo.map(() => ({ n: 0, sum: 0, t: -1 })), knock = (i, v) => { const k = knocks[i]; if (sim.t - k.t > 0.25) { k.n++; k.sum += v; } else if (v > k.last) k.sum += v - k.last; else return; k.last = v; k.t = sim.t; }; // on the Long Haul a knock costs money instead of the level
  const lose = why => { if (!level.road && !sim.won && !sim.lost) { sim.lost = true; sim.why = why; } };
  let ticks = 0, g = g0;
  // ---- only on the Long Haul: wind on the machine, weak bridges, joints that tear out ----
  const gusts = level.winds || [], sails = gusts.length ? [...groups.values()].filter(b => b !== ground).map(b => { const ys = design.parts.filter(p => partBody.get(p.id).b === b).flatMap(p => p.k === 'w' ? [p.y - p.r, p.y + p.r] : p.pts.map(q => toWorld(p, q)[1])); return [b, Math.max(...ys) - Math.min(...ys)]; }).concat(cargo.map((b, i) => [b, level.cargo[i].h || 2 * level.cargo[i].r])) : [];
  const middle = b => { B.b2Body_GetWorldCenterInto(b.id, S); const f = F(2); return [f[0], f[1]]; }, loose = decks.length ? [...[...groups.values()].filter(b => b !== ground), ...cargo, ...props] : [], kg = new Map(loose.map(b => [b, B.b2Body_GetMass(b.id)]));
  const weighDecks = () => { for (const d of decks) { if (d.down) continue; const { x, y, w } = d.o; d.load = loose.reduce((t, b) => { const c = middle(b); return t + (c[0] > x && c[0] < x + w && c[1] > y - 0.3 && c[1] < y + 2.6 ? kg.get(b) : 0); }, 0); d.over = d.load > d.o.holds ? d.over + 6 / HZ : 0; if (d.over > 0.35) { d.down = true; B.b2Body_SetType(d.b.id, B.b2BodyType.b2_dynamicBody); d.b.type = 'b2_dynamicBody'; } } };
  const tear = () => { for (const w of weak) { if (w.gone) continue; B.b2Joint_GetConstraintForceInto(w.id, S); const f = F(2), now = Math.min(3, Math.sqrt(f[0] * f[0] + f[1] * f[1]) / w.holds); w.load += (now - w.load) * 0.08; if (w.load > w.peak) w.peak = w.load; if (w.load > 1) for (const o of weak) if (o.j === w.j && !o.gone) { o.gone = true; B.b2DestroyJoint(o.id); sim.gone.add(o.j.id); sim.torn.push(o.j.id); } } };
  const sim = {
    gone: new Set(), torn: [], stopped: false, knocks, decks, // gone: joints that tore out, stopped: two pinned parts on the same layer have met
    slid: false, t: 0, held: 0, won: false, lost: false, why: null, levers: [0, 0, 0, 0], buttons: (level.buttons || []).map(() => false), got: 0, need, windy: false, half: false,
    step() {
      const dt = 1 / HZ;
      for (const d of drives) d.set(d.v = d.j.mode === 'auto' ? d.j.dir : sim.levers[d.j.lever] * d.j.dir); if (!sim.slid && !level.quiet && ticks % 12 === 0) watch();
      if (ticks % 4 === 0) { level.buttons?.forEach((b, i) => { sim.buttons[i] = (b.latch && sim.buttons[i]) || occupied(b.at); }); for (const m of movers) if (m.m.k === 'ferry') { const [x, y] = read(m.b); m.on = occupied([m.m.deck[0] + x - m.b.x, m.m.deck[1] + y - m.b.y, m.m.deck[2], m.m.deck[3]]); } }
      for (const o of movers) {
        const m = o.m; if (m.k === 'spin') { B.b2Body_SetAngularVelocity(o.b.id, m.speed * DEG); continue; }
        if (m.k === 'gate' || m.k === 'ferry') { if (m.k === 'ferry') o.wait = o.on ? (o.wait || 0) + dt : 0; const want = (m.k === 'ferry' ? o.wait > (m.wait || 0) : [].concat(m.button).every(i => sim.buttons[i])) ? 1 : 0; o.f += Math.max(-dt / (m.close ?? m.secs), Math.min(dt / m.secs, want - o.f)); if (m.timed && sim.t > m.timed) o.f = Math.min(1, (sim.t - m.timed) / m.secs); } else o.f = wave(m, sim.t + dt);
        const [x, y] = read(o.b); B.b2Body_SetLinearVelocityXY(o.b.id, (o.b.x + m.to[0] * o.f - x) / dt, (o.b.y + m.to[1] * o.f - y) / dt);
      }
      level.props?.forEach((p, i) => { // t: when it appears. every: seconds until it goes back up and falls again.
        const o = props[i]; if (!p.t || sim.t < (o.next ?? p.t)) return; magnets?.drop(o); if (!o.out) { o.out = true; B.b2Body_Enable(o.id); } else { B.b2Body_SetTransform(o.id, V(p.x, p.y), keep(B.b2MakeRot(p.a || 0))); B.b2Body_SetLinearVelocityXY(o.id, 0, 0); B.b2Body_SetAngularVelocity(o.id, 0); }
        o.next = p.every ? (o.next ?? p.t) + p.every : Infinity;
      });
      if (level.flip) { const w = sim.buttons[level.flip.button] ? -g0 : g0; if (w !== g) { g = w; B.b2World_SetGravityXY(world, 0, g); } }
      if (level.wind) { const w = level.wind; sim.windy = sim.t % (w.on + w.off) < w.on; if (sim.windy) for (const b of cargo) { const x = read(b)[0]; if (x > w.from && x < w.to) B.b2Body_ApplyForceToCenterXY(b.id, w.force, 0, true); } }
      for (const w of gusts) if (sim.t % (w.on + w.off) < w.on) for (const [b, tall] of sails) { const [x] = read(b); if (x > w.from && x < w.to) B.b2Body_ApplyForceToCenterXY(b.id, w.force * tall, 0, true); }
      if (decks.length && ticks % 6 === 0) weighDecks();
      for (const l of level.links || []) if (l.oneWay) { const b = props[l.b]; if (B.b2Body_GetAngularVelocity(b.id) * l.oneWay < 0) B.b2Body_SetAngularVelocity(b.id, 0); } // a wheel with a catch
      if (magnets) { magnets.switch(sim.levers); magnets.pull(); }
      B.b2World_Step(world, dt, SUB); sim.t += dt; ticks++; magnets?.weigh(); if (weak) tear();
      if (!sim.stopped && ticks % 6 === 0) sim.stopped = limits.some(([id, h, j]) => !sim.gone.has(j.id) && Math.abs(B.b2RevoluteJoint_GetCurrentAngle(id)) > h - 0.01);
      for (const [w, o] of turned) { const a = pose(props[w.prop]).a; let d = a - o.last; d -= Math.round(d / 2 / Math.PI) * 2 * Math.PI; o.sum += d; o.last = a; sim.turned = o.sum / DEG; }
      cargo.forEach((b, i) => { const c = level.cargo[i]; if (c.tough) { const v = velocity(b), h = speeds[i]; h.push(v); if (h.length > 4) { const o = h.shift(); const hard = Math.hypot(v[0] - o[0], v[1] - o[1] - g * dt * 4); if (sim.t > 0.1 && hard > c.tough) { if (!level.road) lose('broke'); else if (sim.t > 1) knock(i, hard - c.tough); } } } if (c.tilt && Math.abs(pose(b).a) > c.tilt * DEG) lose('tipped'); if (c.frail) { const [x, y] = read(b); if (props.some((o, k) => { if (level.props[k].t && !o.out) return false; const [u, v] = read(o); if (!level.props[k].r || Math.hypot(u - x, v - y) > c.r + level.props[k].r + 0.015) return false; return o.fast > 2 || Math.hypot(...velocity(o)) > 2; })) lose('broke'); } if (read(b)[1] < level.view[1] - 3) lose('fell'); });
      if (level.cargo.some(c => c.frail)) for (const o of props) o.fast = Math.hypot(...velocity(o)); // how fast each rock was going just before it hit
      if (level.props) props.forEach((b, i) => { const p = level.props[i]; if (p.stand && Math.abs(pose(b).a) > 40 * DEG) lose('stack'); });
      if ((level.goals.length || win.length) && !sim.won) { sim.half = false; sim.got = level.goals.length ? delivered() : 0; const ok = !sim.lost && sim.got >= (level.goals.length ? need : 0) && win.every(met); sim.held = ok ? sim.held + dt : 0; if (sim.held >= (level.hold ?? HOLD)) sim.won = true; }
      if (level.limit && sim.t > level.limit) lose('time');
    },
    part(id) { const e = partBody.get(id), [x, y, c, s] = read(e.b); return { x: x + e.dx * c - e.dy * s, y: y + e.dx * s + e.dy * c, a: e.a + Math.atan2(s, c) }; },
    cargo: i => pose(cargo[i]), prop: i => pose(props[i]), out: i => !level.props[i].t || !!props[i].out, mover: i => pose(movers[i].b), velocity: i => velocity(cargo[i]),
    load: id => drives.find(d => d.id === id)?.load() ?? 0, // share of a cylinder's strength in use, 0 to 1
    len: id => drives.find(d => d.id === id).len(),
    strain: id => weak?.reduce((m, w) => w.j.id === id && !w.gone ? Math.max(m, w.load) : m, 0) ?? 0, peaks: () => new Map((weak || []).map(w => [w.j.id, w.peak])), deck: i => pose(decks[i].b), // strain: 1 is where it tears
    magnets: magnets?.list ?? [], // { p, on, held, load: share of its strength in use, drops: how often the load tore off }
    hash: () => B.b2World_GetStateHash(world),
    destroy() { B.b2DestroyWorld(world); },
  };
  return sim;
}

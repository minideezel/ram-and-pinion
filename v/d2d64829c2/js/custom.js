// Levels made by players: plain data that fits in a link, turned into the same kind of level the game ships with.
// line: the ground from left to right, a point can carry the surface of the stretch after it ('ice', or a belt speed). goals: delivery boxes.
// zone: where building is allowed (null = anywhere). items: everything else. Items refer to each other by their place in that list.
import { floor } from './levels/parts.js'; import { tangled, rot, intoLevel, inside, area2, ruleText } from './model.js'; import { cargoShapes } from './shapes.js';
export const CARGO = ['crate', 'ball', 'egg', 'bottle', 'vase', 'gravel'], LOOSE = ['rock', 'box', 'drum', 'frame'], MOVING = ['lift', 'press', 'spin', 'gate', 'ferry', 'button'], SOLID = ['block', 'shape'], MOST = { items: 100, points: 80, goals: 4, corners: 40, links: 40 }, G = { earth: 9.8, mars: 3.7, moon: 1.63 };
export const KINDS = { crate: 'Crate', ball: 'Ball', egg: 'Egg', bottle: 'Bottle', vase: 'Vase', gravel: 'Stone', rock: 'Rock', box: 'Box', drum: 'Drum', frame: 'Steel part', block: 'Block', shape: 'Shape', bolt: 'Bolt', lift: 'Lift', press: 'Press', spin: 'Spinner', gate: 'Gate', ferry: 'Ferry', button: 'Button' };
export const family = k => [CARGO, LOOSE, MOVING, SOLID].find(f => f.includes(k)) || [k];
// What each kind can have: [lowest, highest, what a new one starts with]
const SIZE = [0.05, 100], AT = [-80, 80], TRIP = [-15, 15];
export const FIELDS = {
  crate: { w: [0.2, 3, 0.7], h: [0.2, 3, 0.5], m: [1, 400, 15] }, ball: { r: [0.1, 1, 0.3], m: [1, 100, 8] }, egg: { m: [1, 10, 2] }, bottle: { m: [1, 20, 4] }, vase: { m: [1, 30, 5] }, gravel: { r: [0.08, 0.5, 0.15], m: [1, 50, 3] },
  rock: { r: [0.08, 0.6, 0.2], m: [1, 200, 8] }, box: { w: [0.05, 8, 0.5], h: [0.03, 3, 0.5], m: [1, 400, 10] }, drum: { r: [0.1, 1, 0.3], m: [1, 200, 10] }, frame: { m: [1, 400, 20] },
  block: { w: [...SIZE, 1], h: [...SIZE, 0.4], v: [-4, 4, 1.5] }, shape: { v: [-4, 4, 1.5] }, bolt: {}, button: { w: [0.1, 3, 0.7], h: [0.05, 2, 0.25] },
  lift: { w: [...SIZE, 1.6], h: [0.05, 5, 0.15], dx: [...TRIP, 0], dy: [...TRIP, 2], p: [2, 30, 8] }, press: { w: [...SIZE, 0.8], h: [0.05, 5, 0.6], dx: [...TRIP, 0], dy: [...TRIP, -1.2], p: [2, 30, 4] },
  spin: { w: [0.3, 8, 2], h: [0.05, 1, 0.15], v: [-360, 360, 60] }, gate: { w: [...SIZE, 0.2], h: [0.05, 20, 1.6], dx: [...TRIP, 0], dy: [...TRIP, 1.8] }, ferry: { w: [0.5, 10, 3], h: [0.1, 2, 0.35], dx: [...TRIP, 4], dy: [...TRIP, 0], p: [1, 30, 7] },
};
// Things only some of them have, left out when they do not apply. 1 = yes or no, otherwise [lowest, highest].
const EXTRA = {
  soft: [1, 20], up: [1, 89], knob: 1, feet: [0.05, 1], hang: 1, frail: 1, to: [0, 3], w: [0.1, 2], h: [0.1, 3], seed: [1, 999], // cargo. soft and up: 1 = the usual strictness, more = the exact limit. to: which delivery zone
  fr: [0, 1.5], mark: 1, stand: 1, rope: 1, brick: 1, rubber: 1, t: [0, 60], every: [0.5, 60], a: [-360, 360], // loose things. mark: has to go below the line. t, every: falls from the sky
  steel: 1, // a magnet can hold it
  stay: 1, side: [-1, 1], ph: [0, 1], secs: [0.1, 30], timed: [0.5, 120], wait: [0, 10], // moving things
}, WHOLE = ['seed', 'to', 'side'], ZERO = ['fr', 'to', 'wait'], egg4 = ['soft', 'up', 'w', 'h', 'fr', 'to'];
const HAS = { crate: ['soft', 'up', 'knob', 'feet', 'hang', 'fr', 'to', 'steel'], ball: ['soft', 'frail', 'fr', 'to', 'steel'], egg: egg4, bottle: egg4, vase: egg4, gravel: ['seed', 'a', 'fr', 'to', 'steel'], rock: ['seed', 'a', 'fr', 'mark', 't', 'every'], box: ['a', 'fr', 'mark', 'stand', 'rope', 'brick', 'steel'], drum: ['fr', 'mark', 'rubber', 'steel'], frame: ['fr', 'mark'], block: ['a', 'steel'], shape: ['steel'], button: ['stay', 'side'], lift: ['ph', 'fr', 'steel'], press: ['ph', 'fr', 'steel'], spin: ['fr', 'steel'], gate: ['secs', 'timed', 'fr', 'steel'], ferry: ['wait', 'fr', 'steel'] };
export const canBeSteel = k => !!HAS[k]?.includes('steel');
const FRAIL = { egg: { w: 0.36, h: 0.46, tough: 2.4, friction: 0.5 }, bottle: { w: 0.3, h: 0.9, tough: 2.6, tilt: 20, friction: 0.5 }, vase: { w: 0.42, h: 0.7, tough: 2.6, tilt: 20, friction: 0.5 } }, PARTS = ['plate', 'wheel', 'motor', 'cyl', 'magnet'];
export const fresh = (k, x, y) => ({ k, x, y, ...Object.fromEntries(Object.entries(FIELDS[k]).map(([f, a]) => [f, a[2]])), ...(SOLID.includes(k) ? { s: 'plain' } : {}), ...(k === 'shape' ? { pts: [[-0.5, -0.3], [0.5, -0.3], [0, 0.4]] } : k === 'frame' ? { polys: [[[-0.5, -0.05], [0.5, -0.05], [0.5, 0.05], [-0.5, 0.05]]] } : {}) });
export const starter = () => ({ v: 1, n: 'My level', j: '', line: [[-6, 0], [14, 0]], goals: [[10, 0, 2.2, 1.3]], zone: [0, 0, 3.8, 2.2], g: 'earth', fit: 0, hold: 0.5, limit: 0, max: 0, items: [fresh('crate', 4.8, 0.25)] });
export const xy = line => line.map(p => [p[0], p[1]]); // the ground without its surfaces

const fine = v => typeof v === 'number' && Number.isFinite(v), num = (v, lo, hi, or) => fine(v) ? Math.round(Math.max(lo, Math.min(hi, v)) * 1e5) / 1e5 : or, text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n) : '';
const rect = r => Array.isArray(r) && r.length === 4 && r.every(fine) ? [num(r[0], ...AT), num(r[1], ...AT), num(r[2], 0.2, 60), num(r[3], 0.2, 60)] : null;
const ring = (p, most) => { if (!Array.isArray(p) || p.length < 3 || p.length > most) return null; const q = p.map(a => Array.isArray(a) ? [num(a[0], -160, 160, null), num(a[1], -160, 160, null)] : [null]); return q.some(a => a.includes(null)) || tangled(q) || Math.abs(area2(q)) < 1e-3 ? null : q; }; // a simple outline
const list = (v, most, f) => Array.isArray(v) ? v.slice(0, most).map(f).filter(x => x != null) : [];
// Data from a link or from storage: copies only what is known, keeps numbers in range. Returns null if it is no level at all.
export function readCustom(raw) {
  if (!raw || raw.v !== 1 || !Array.isArray(raw.line) || !Array.isArray(raw.items) || !Array.isArray(raw.goals)) return null;
  const line = raw.line.slice(0, MOST.points).map(p => { if (!Array.isArray(p)) return [null]; const q = [num(p[0], ...AT, null), num(p[1], ...AT, null)], v = p[2] === 'ice' ? 'ice' : num(p[2], -4, 4, 0); if (v) q.push(v); return q; }); if (line.length < 2 || line.some(p => p.includes(null)) || tangled(floor(xy(line)).pts)) return null;
  const items = []; for (const o of raw.items.slice(0, MOST.items)) {
    const F = o && Object.hasOwn(FIELDS, o.k) && FIELDS[o.k]; if (!F) return null; const x = num(o.x, ...AT, null), y = num(o.y, ...AT, null); if (x === null || y === null) return null; const q = { k: o.k, x, y }; for (const [f, [lo, hi, or]] of Object.entries(F)) q[f] = num(o[f], lo, hi, or);
    for (const f of HAS[o.k] || []) { if (f === 'a') continue; const e = EXTRA[f], v = e === 1 ? (o[f] ? 1 : 0) : num(o[f], ...e, null); if (v === null || (!v && !(ZERO.includes(f) && e !== 1))) continue; q[f] = WHOLE.includes(f) ? Math.round(v) : v; if (!q[f] && !ZERO.includes(f)) delete q[f]; }
    if (SOLID.includes(o.k)) q.s = ['ice', 'belt'].includes(o.s) ? o.s : 'plain'; if (HAS[o.k]?.includes('a')) { const a = num(o.a, -360, 360, 0); if (a) q.a = a; }
    if (o.k === 'shape' || (o.k === 'spin' && o.pts)) { q.pts = ring(o.pts, MOST.corners); if (!q.pts) return null; } if (o.k === 'frame') { q.polys = list(o.polys, 12, p => ring(p, 12)); if (!q.polys.length) return null; } if (o.k === 'gate' && Array.isArray(o.btn)) q.btn = o.btn; items.push(q);
  }
  const is = (i, kinds) => Number.isInteger(i) && kinds.includes(items[i]?.k); for (const o of items) if (o.btn) { o.btn = [...new Set(o.btn.slice(0, 20))].filter(i => is(i, ['button'])); if (!o.btn.length) delete o.btn; }
  const d = { v: 1, n: text(raw.n, 40) || 'A level', j: text(raw.j, 140), line, goals: raw.goals.slice(0, MOST.goals).map(rect).filter(Boolean), zone: rect(raw.zone), g: Object.hasOwn(G, raw.g) ? raw.g : 'earth', fit: raw.fit ? 1 : 0, hold: num(raw.hold, 0.5, 3, 0.5), limit: num(raw.limit, 0, 180, 0), max: Math.round(num(raw.max, 0, 60, 0)), items };
  // ---- the rarer things, only there when used ----
  if (d.zone && rect(raw.zone2)) d.zone2 = rect(raw.zone2); const need = Math.round(num(raw.need, 0, 99, 0)); if (need) d.need = need; if (is(raw.flip, ['button'])) d.flip = raw.flip;
  if (Array.isArray(raw.wind) && raw.wind.length === 5 && raw.wind.every(fine)) { const [a, b, f, on, off] = raw.wind; d.wind = [num(Math.min(a, b), ...AT), num(Math.max(a, b), ...AT), num(f, -2000, 2000), num(on, 0.2, 60), num(off, 0, 60)]; }
  const links = list(raw.links, MOST.links, l => { if (!l || !is(l.b, LOOSE) || !(l.a === -1 || (is(l.a, LOOSE) && l.a !== l.b))) return null; const x = num(l.x, ...AT, null), y = num(l.y, ...AT, null); if (x === null || y === null) return null; const q = { a: l.a, b: l.b, x, y }, drag = num(l.drag, 0, 500, 0); if (drag) q.drag = drag; if (l.touch) q.touch = 1; if (l.way === 1 || l.way === -1) q.way = l.way;
    if (Array.isArray(l.slide) && l.slide.length === 5 && l.slide.every(fine)) q.slide = [num(l.slide[0], -180, 180), num(l.slide[1], -10, 0), num(l.slide[2], 0, 10), num(l.slide[3], 0, 5000), num(l.slide[4], 0, 20)]; if (q.slide && Array.isArray(l.coil) && l.coil.length === 4 && l.coil.every(fine)) q.coil = [num(l.coil[0], ...AT), num(l.coil[1], ...AT), num(l.coil[2], -3, 3), num(l.coil[3], 0.05, 3)]; return q; }); if (links.length) d.links = links;
  const win = list(raw.win, 4, w => w?.k === 'below' && Array.isArray(w.x) && [w.y, w.x[0], w.x[1]].every(fine) ? { k: 'below', y: num(w.y, ...AT), x: [num(Math.min(w.x[0], w.x[1]), ...AT), num(Math.max(w.x[0], w.x[1]), ...AT)], ...(Array.isArray(w.at) && w.at.length === 2 && w.at.every(fine) ? { at: w.at.map(v => num(v, ...AT)) } : {}), ...(text(w.say, 40) ? { say: text(w.say, 40) } : {}) } : w?.k === 'buttons' ? { k: 'buttons' } : ['level', 'turn'].includes(w?.k) && is(w.i, LOOSE) ? { k: w.k, i: w.i, deg: w.k === 'turn' ? num(w.deg, 10, 7200, 360) : num(w.deg, 1, 45, 5) } : null); if (win.length) d.win = win;
  if (raw.kit && typeof raw.kit === 'object') { const k = {}; for (const f of [...PARTS, 'any']) { const n = Math.round(num(raw.kit[f], 0, 40, 0)); if (n) k[f] = n; } const c = Math.round(num(raw.kit.corners, 0, 24, 0)); if (c >= 3) k.corners = c; d.kit = k; }
  if (raw.rules && typeof raw.rules === 'object') { const r = {}, R = raw.rules, no = PARTS.filter(p => Array.isArray(R.no) && R.no.includes(p)); if (no.length) r.no = no; if (R.auto) r.auto = true; for (const [f, lo, hi] of [['len', 0.25, 4], ['force', 500, 30000], ['speed', 30, 900]]) { const v = num(R[f], lo, hi, 0); if (v) r[f] = v; } if (Object.keys(r).length) d.rules = r; }
  return d;
}

// ---------- the size and outline of an item ----------
export const dims = o => [o.w ?? FRAIL[o.k]?.w ?? 0.2, o.h ?? FRAIL[o.k]?.h ?? 0.2];
export const outlines = o => o.polys || (o.pts ? [o.pts] : o.r || o.k === 'bolt' ? null : (([w, h]) => [[[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]])(dims(o))); // null: it is round
export const reachOf = o => { const q = outlines(o)?.flat(); return q ? Math.max(...q.map(p => Math.hypot(...p))) : o.r || 0.1; };
const box = o => { const a = (o.a || 0) * Math.PI / 180; return outlines(o)[0].map(([x, y]) => { const q = a ? rot(a, x, y) : [x, y]; return [r7(o.x + q[0]), r7(o.y + q[1])]; }); }, r7 = v => Math.round(v * 1e7) / 1e7;

// ---------- into a playable level ----------
const rad = a => Math.round(a * Math.PI / 180 * 1e6) / 1e6;
const cargo = o => {
  const base = FRAIL[o.k] || {}, tough = o.soft > 1 ? o.soft : o.soft ? 3 : base.tough, tilt = o.up > 1 ? o.up : o.up ? 30 : base.tilt, fr = o.fr ?? base.friction, c = { k: o.k === 'gravel' ? 'stone' : o.k, x: o.x, y: o.y, mass: o.m }; if (o.r) c.r = o.r; else [c.w, c.h] = dims(o);
  if (o.k === 'gravel') { c.seed = o.seed || 1; c.a = rad(o.a || 0); } if (o.knob) c.knob = true; if (o.feet) c.feet = o.feet; if (o.hang) c.hanger = true; if (o.frail) c.frail = true; if (tough) c.tough = tough; if (tilt) c.tilt = tilt; if (fr != null) c.friction = fr; if (o.to != null) c.g = o.to; if (o.steel) c.metal = true; return c;
};
const loose = (o, i) => {
  const p = { k: { rock: 'stone', box: 'box', drum: 'ball', frame: 'poly' }[o.k], x: o.x, y: o.y, mass: o.m, look: o.k === 'rock' ? 'stone' : o.k === 'frame' || o.steel ? 'steel' : o.brick ? 'brick' : o.rubber ? 'rubber' : 'wood' }; if (o.r) p.r = o.r; if (o.k === 'box') { p.w = o.w; p.h = o.h; } if (o.k === 'rock') p.seed = o.seed || i + 1; if (o.polys) p.polys = o.polys;
  if (o.a) p.a = rad(o.a); if (o.fr != null) p.friction = o.fr; for (const f of ['mark', 'stand', 'rope']) if (o[f]) p[f] = true; if (o.t) p.t = o.t; if (o.t && o.every) p.every = o.every; return p;
};
const surface = s => s === 'ice' ? { friction: 0.03 } : s ? { belt: s } : {};
export function compile(d) {
  const at = (...ks) => d.items.map((o, i) => ks.includes(o.k) ? i : -1).filter(i => i >= 0), of = (...ks) => at(...ks).map(i => d.items[i]), bi = at('button'), pi = at(...LOOSE), prop = i => pi.indexOf(i), ground = floor(xy(d.line));
  const buttons = of('button').map(o => ({ at: [r7(o.x - o.w / 2), r7(o.y - o.h / 2), o.w, o.h], ...(o.stay ? { latch: true } : {}), ...(o.side ? { side: o.side } : {}) }));
  const movers = of(...MOVING.slice(0, 5)).map(o => { const m = { ...(o.fr != null ? { friction: o.fr } : {}), ...(o.steel ? { metal: true } : {}) }; if (o.k === 'spin') return { ...m, k: 'spin', at: [o.x, o.y], pts: box(o), speed: o.v }; m.to = [o.dx, o.dy];
    if (o.k === 'ferry') { const w = o.w / 2, h = o.h / 2; return { ...m, k: 'ferry', pts: [[-w, -h], [w, -h], [w, h - 0.06], [w - 0.1, h], [0.1 - w, h], [-w, h - 0.06]].map(([x, y]) => [r7(o.x + x), r7(o.y + y)]), secs: o.p, wait: o.wait ?? 2, deck: [r7(o.x - w), r7(o.y + h), o.w, 1.5] }; }
    if (o.k === 'gate') return { ...m, k: 'gate', pts: box(o), secs: o.secs || 1.2, button: o.btn ? o.btn.map(i => bi.indexOf(i)) : o.timed || !bi.length ? [-1] : bi.map((_, i) => i), ...(o.timed ? { timed: o.timed } : {}) }; return { ...m, k: o.k === 'lift' ? 'cycle' : 'slam', pts: box(o), period: o.p, ...(o.ph ? { phase: o.ph } : {}) }; });
  if (d.line.some(p => p[2])) ground.edges = ground.pts.map((_, i) => surface(d.line[i - 1]?.[2])); // floor() puts one point in front
  const level = { solids: [ground, ...of(...SOLID).map(o => ({ pts: box(o), ...surface(o.s === 'belt' ? o.v : o.s === 'ice' && 'ice'), ...(o.steel ? { metal: true } : {}) }))], cargo: of(...CARGO).map(cargo), props: of(...LOOSE).map(loose), movers, buttons, anchors: of('bolt').map(o => [o.x, o.y]), goals: d.goals, tip: '', quiet: true, custom: true, gravity: G[d.g], hold: d.hold };
  if (d.zone) level.zone = d.zone; if (d.zone2) level.zone2 = d.zone2; if (d.fit) level.fit = 1; if (d.limit) level.limit = d.limit; const rules = { ...d.rules, ...(d.max ? { max: d.max } : {}) }; if (Object.keys(rules).length) level.rules = rules; if (d.kit) level.kit = d.kit; if (d.need && d.need <= level.cargo.length) level.need = d.need;
  if (d.wind) level.wind = { from: d.wind[0], to: d.wind[1], force: d.wind[2], on: d.wind[3], off: d.wind[4] }; if (d.flip != null) level.flip = { button: bi.indexOf(d.flip) };
  if (d.links) level.links = d.links.map(l => ({ a: l.a < 0 ? null : prop(l.a), b: prop(l.b), at: [l.x, l.y], ...(l.drag ? { drag: l.drag } : {}), ...(l.touch ? { touch: true } : {}), ...(l.way ? { oneWay: l.way } : {}), ...(l.slide ? { slide: { dir: l.slide[0], lo: l.slide[1], hi: l.slide[2], hold: l.slide[3], spring: l.slide[4] } } : {}), ...(l.coil ? { coil: { foot: [l.coil[0], l.coil[1]], top: l.coil[2], w: l.coil[3] } } : {}) }));
  if (d.win) level.win = d.win.map(({ i, ...w }) => i == null ? w : { ...w, prop: prop(i) });
  if (level.cargo.some(c => c.g != null)) level.goalNames = d.goals.map((_, i) => { const k = [...new Set(of(...CARGO).filter(o => o.to === i).map(o => o.k))]; return k.length === 1 ? `${KINDS[k[0]]} here` : 'Deliver here'; });
  level.view = extent(d); return level;
}
// Everything worth seeing, with some air around it.
export function extent(d) {
  const xs = d.line.map(p => p[0]), ys = d.line.map(p => p[1]), L = d.line, put = (x, y) => { xs.push(x); ys.push(y); }; if (L.length > 2 || xs[1] - xs[0] > 4) { xs.shift(); xs.pop(); xs.push(L[0][0] + Math.min(5, (L[1][0] - L[0][0]) * 0.8), L.at(-1)[0] - Math.min(5, (L.at(-1)[0] - L.at(-2)[0]) * 0.8)); } // the ends run on, no need to see all of them
  for (const r of [...d.goals, ...(d.zone ? [d.zone] : []), ...(d.zone2 ? [d.zone2] : [])]) { put(r[0], r[1]); put(r[0] + r[2], r[1] + r[3]); } const big = []; for (const o of d.items) { if (o.k === 'shape' || (o.k === 'block' && Math.max(o.w, o.h) > 12)) { big.push(o); continue; } const s = o.r || Math.max(...dims(o)) / 2; for (const [x, y] of [[o.x, o.y], [o.x + (o.dx || 0), o.y + (o.dy || 0)]]) { put(x - s, y - s); put(x + s, y + s); } }
  for (const w of d.win || []) if (w.k === 'below') { put(w.x[0], w.y); put(w.x[1], w.y); }
  const X = [Math.min(...xs), Math.max(...xs)], Y = [Math.min(...ys), Math.max(...ys)], near = (v, [lo, hi], by) => Math.max(lo - by, Math.min(hi + by, v)); for (const o of big) for (const [x, y] of outlines(o)[0]) put(near(o.x + x, X, 2), near(o.y + y, Y, 1.5)); // rock can go on for ever
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return [x0 - 0.8, y0 - 0.8, Math.max(x1 + 0.8, x0 + 6), Math.max(y1 + 1, y0 + 4)];
}
// What still has to be put right before the level can be played.
export function problems(d) {
  const L = compile(d), out = [], win = d.win || []; if (!L.cargo.length && !win.length) out.push('Add something to deliver.'); if (!d.goals.length && !win.length) out.push('Add a delivery zone.');
  const hits = L.cargo.some((c, i) => { const rest = { ...L, cargo: L.cargo.filter((_, k) => k !== i), props: [] }; return cargoShapes(c).filter(s => !s.light).some(s => intoLevel({ parts: [s.r ? { id: 1, k: 'w', r: s.r, x: c.x, y: c.y, a: 0 } : { id: 1, k: 'p', pts: s.pts, x: c.x, y: c.y, a: c.a || 0 }] }, rest).length); }); if (hits) out.push('The cargo is stuck inside something. Move it into the open.');
  if (!win.length && L.cargo.length && d.goals.length && L.cargo.every(c => d.goals.some(g => inside([[g[0], g[1]], [g[0] + g[2], g[1]], [g[0] + g[2], g[1] + g[3]], [g[0], g[1] + g[3]]], [c.x, c.y])))) out.push('The cargo already starts in the delivery zone.');
  if (d.items.some(o => o.k === 'gate' && !o.timed) && !d.items.some(o => o.k === 'button')) out.push('Add a button that opens the gate.'); if (win.some(w => w.k === 'buttons') && !d.items.some(o => o.k === 'button')) out.push('Add a button to press.'); if (win.some(w => w.k === 'below') && !d.items.some(o => o.mark)) out.push('Choose what has to go below the line.'); return out;
}
// What makes this level special, for the settings: [where it is kept, what it does].
export function specials(d) {
  const out = Object.entries(d.rules || {}).map(([k, v]) => [`rules.${k}`, ruleText({ cargo: [], rules: { [k]: v } })]); if (d.kit?.corners) out.push(['kit.corners', `Plates have at most ${d.kit.corners} corners.`]); if (d.zone2) out.push(['zone2', 'There is a second build zone.']); if (d.wind) out.push(['wind', `Wind blows the cargo to the ${d.wind[2] < 0 ? 'left' : 'right'} now and then.`]); if (d.flip != null) out.push(['flip', 'A button turns gravity upside down.']);
  (d.win || []).forEach((w, i) => out.push([`win.${i}`, w.k === 'below' ? 'Marked things have to go below the line.' : w.k === 'buttons' ? 'All buttons have to be pressed at once.' : w.k === 'turn' ? `The wheel has to turn ${w.deg} degrees.` : 'The beam has to come to rest level.'])); return out;
}

// ---------- a level of the game as a starting point ----------
export function fromLevel(l, n, j) {
  const deg = a => (a || 0) * 180 / Math.PI, items = [], add = o => items.push(o) - 1, same = (a, b) => Math.abs(a - b) < 1e-9, mid = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, square: pts.length === 4 && pts.every(p => (same(p[0], x0) || same(p[0], x1)) && (same(p[1], y0) || same(p[1], y1))) }; }, top = s => s.belt || (s.friction < 0.2 ? 'ice' : 0), some = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== false));
  // the ground: one line from left to right, or several stretches with a surface each
  let line = [], edge, was; const lands = l.solids.filter(s => s.line), flat = p => p.at(-1)[1] === -30 && p.at(-2)[1] === -30 && p[0][1] === p[1][1] && p.at(-3)[1] === p.at(-4)[1]; let base = lands.length ? -1 : l.solids.findIndex(s => flat(s.pts)); if (base >= 0) line = l.solids[base].pts.slice(1, -3).map(p => [...p]);
  else if (!lands.length) { base = l.solids.reduce((m, s, i) => Math.max(...s.pts.map(p => p[0])) >= Math.max(...l.solids[m].pts.map(p => p[0])) ? i : m, 0); const p = l.solids[base].pts, i = p.findIndex((q, k) => q[1] === -30 && p[(k + 1) % p.length][1] > -30), q = [...p.slice(i + 1), ...p.slice(0, i)].filter(q => q[1] > -30), low = Math.min(...q.map(q => q[1])) - 1.5; line = [[q[0][0] - 3, low], [q[0][0], low], ...q.map(q => [...q])]; } // no ground line of its own: take the rock that reaches furthest to the right
  for (const s of lands) { const pts = s.pts.slice(...s.line).map(p => [...p]), v = top(s), last = line.at(-1); if (v) for (const p of pts.slice(0, -1)) p.push(v); if (last && same(last[0], pts[0][0]) && same(last[1], pts[0][1])) line.pop(); else if (last) { const e = edge, b = s.pts[s.line[0] - 1], w = q => v ? [...q, v] : [...q]; if (was) last.push(was); line.push(was ? [...e, was] : [...e], [e[0], e[1] - 2.4], w([b[0], b[1] - 2.4]), w(b)); } line.push(...pts); edge = s.pts[s.line[1]]; was = v; } // a gap between two stretches keeps its rounded edges
  if (line[0][1] === line[1][1]) line[0][0] = Math.max(line[0][0], Math.min(l.view[0] - 12, line[1][0] - 1)); if (line.at(-1)[1] === line.at(-2)[1]) line.at(-1)[0] = Math.min(line.at(-1)[0], Math.max(l.view[2] + 12, line.at(-2)[0] + 1)); // it runs on past both ends anyway
  for (const s of l.solids.filter((s, i) => !s.line && i !== base)) { const b = mid(s.pts), v = top(s), o = { k: b.square ? 'block' : 'shape', x: b.x, y: b.y, ...(s.metal ? { steel: 1 } : {}), s: v === 'ice' ? 'ice' : v ? 'belt' : 'plain', ...(v && v !== 'ice' ? { v } : {}) }; add(b.square ? { ...o, w: b.w, h: b.h } : { ...o, pts: s.pts.map(p => [p[0] - b.x, p[1] - b.y]) }); }
  for (const c of l.cargo) add(some({ k: c.k === 'stone' ? 'gravel' : c.k, x: c.x, y: c.y, r: c.r, w: c.w, h: c.h, m: c.mass, soft: c.tough, up: c.tilt, knob: c.knob, feet: c.feet, hang: c.hanger, frail: c.frail, to: c.g, seed: c.seed, a: c.a && deg(c.a), fr: c.friction ?? (FRAIL[c.k] ? 0.3 : null), steel: c.metal }));
  const prop = (l.props || []).map(p => add(some({ k: { stone: 'rock', box: 'box', ball: 'drum', poly: 'frame' }[p.k], x: p.x, y: p.y, r: p.r, w: p.w, h: p.h, m: p.mass, polys: p.polys, seed: p.seed, a: p.a && deg(p.a), fr: p.friction, mark: p.mark, stand: p.stand, rope: p.rope, brick: p.look === 'brick', rubber: p.look === 'rubber', steel: p.k !== 'poly' && p.look === 'steel', t: p.t, every: p.every })));
  const moving = (l.movers || []).map(m => { const b = mid(m.pts), to = m.to || [0, 0]; return add(some({ k: { cycle: 'lift', slam: 'press' }[m.k] || m.k, x: m.at?.[0] ?? b.x, y: m.at?.[1] ?? b.y, w: b.w, h: b.h, dx: to[0], dy: to[1], p: m.k === 'ferry' ? m.secs : m.period, v: m.speed, ph: m.phase, fr: m.friction, secs: m.secs, timed: m.timed, wait: m.wait, steel: m.metal, pts: m.k === 'spin' && !b.square && m.pts.map(p => [p[0] - m.at[0], p[1] - m.at[1]]) })); });
  const button = (l.buttons || []).map(b => add(some({ k: 'button', x: b.at[0] + b.at[2] / 2, y: b.at[1] + b.at[3] / 2, w: b.at[2], h: b.at[3], stay: b.latch, side: b.side }))); (l.movers || []).forEach((m, i) => { if (m.button != null) items[moving[i]].btn = [].concat(m.button).map(k => button[k]); }); for (const q of l.anchors || []) add({ k: 'bolt', x: q[0], y: q[1] });
  const { max, ...rules } = l.rules || {}, g = l.gravity ?? 9.8, w = l.wind; return readCustom({ v: 1, n, j, line, goals: l.goals, zone: l.zone, zone2: l.zone2, g: Object.keys(G).sort((a, b) => Math.abs(G[a] - g) - Math.abs(G[b] - g))[0], fit: l.fit, hold: l.hold, limit: l.limit, max, need: l.need, items, kit: l.kit, rules, flip: l.flip && button[l.flip.button], wind: w && [w.from, w.to, w.force, w.on, w.off],
    links: l.links?.map(k => ({ a: k.a == null ? -1 : prop[k.a], b: prop[k.b], x: k.at[0], y: k.at[1], drag: k.drag, touch: k.touch, way: k.oneWay, slide: k.slide && [k.slide.dir, k.slide.lo, k.slide.hi, k.slide.hold, k.slide.spring || 0], coil: k.coil && [...k.coil.foot, k.coil.top, k.coil.w] })), win: l.win?.map(({ prop: i, ...q }) => i == null ? q : { ...q, i: prop[i] }) });
}

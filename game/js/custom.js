// Levels made by players: plain data that fits in a link, turned into the same kind of level the game ships with.
// line: the ground from left to right. goals: delivery boxes. zone: where building is allowed (null = anywhere). items: everything else.
import { floor } from './levels/parts.js'; import { tangled, rot, intoLevel, inside } from './model.js'; import { cargoShapes } from './shapes.js';
export const CARGO = ['crate', 'ball', 'egg', 'bottle'], LOOSE = ['rock', 'box', 'drum'], MOVING = ['lift', 'press', 'spin', 'gate', 'button'], MOST = { items: 60, points: 60, goals: 4 }, G = { earth: 9.8, mars: 3.7, moon: 1.6 };
export const KINDS = { crate: 'Crate', ball: 'Ball', egg: 'Egg', bottle: 'Bottle', rock: 'Rock', box: 'Box', drum: 'Drum', block: 'Block', bolt: 'Bolt', lift: 'Lift', press: 'Press', spin: 'Spinner', gate: 'Gate', button: 'Button' };
export const family = k => CARGO.includes(k) ? CARGO : LOOSE.includes(k) ? LOOSE : MOVING.includes(k) ? MOVING : [k];
// What each kind can have: [lowest, highest, what a new one starts with]
const S = 0.05, SIZE = [0.1, 20], AT = [-60, 60];
export const FIELDS = {
  crate: { w: [0.2, 3, 0.7], h: [0.2, 3, 0.5], m: [1, 400, 15] }, ball: { r: [0.1, 1, 0.3], m: [1, 100, 8] }, egg: { m: [1, 10, 2] }, bottle: { m: [1, 20, 4] },
  rock: { r: [0.08, 0.6, 0.2], m: [1, 200, 8] }, box: { w: [0.1, 3, 0.5], h: [0.1, 3, 0.5], m: [1, 400, 10] }, drum: { r: [0.1, 1, 0.3], m: [1, 200, 10] },
  block: { w: [...SIZE, 1], h: [...SIZE, 0.4], v: [-4, 4, 1.5] }, bolt: {}, button: { w: [0.2, 3, 0.7], h: [0.05, 1, 0.25] },
  lift: { w: [...SIZE, 1.6], h: [0.05, 5, 0.15], dx: [-15, 15, 0], dy: [-15, 15, 2], p: [2, 30, 8] }, press: { w: [...SIZE, 0.8], h: [0.05, 5, 0.6], dx: [-15, 15, 0], dy: [-15, 15, -1.2], p: [2, 30, 4] },
  spin: { w: [0.3, 8, 2], h: [0.05, 1, 0.15], v: [-360, 360, 60] }, gate: { w: [...SIZE, 0.2], h: [0.05, 20, 1.6], dx: [-15, 15, 0], dy: [-15, 15, 1.8] },
};
const FLAGS = { crate: ['soft', 'up', 'knob'], ball: ['soft'], egg: [], bottle: [], button: ['stay'] };
export const fresh = (k, x, y) => ({ k, x, y, ...Object.fromEntries(Object.entries(FIELDS[k]).map(([f, a]) => [f, a[2]])), ...(k === 'block' ? { s: 'plain' } : {}) });
export const starter = () => ({ v: 1, n: 'My level', j: '', line: [[-6, 0], [14, 0]], goals: [[10, 0, 2.2, 1.3]], zone: [0, 0, 3.8, 2.2], g: 'earth', fit: 0, hold: 0.5, limit: 0, max: 0, items: [fresh('crate', 4.8, 0.25)] });

const num = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v)) * 1000) / 1000 : or, text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n) : '';
const rect = r => Array.isArray(r) && r.length === 4 && r.every(v => typeof v === 'number' && Number.isFinite(v)) ? [num(r[0], ...AT), num(r[1], ...AT), num(r[2], 0.2, 60), num(r[3], 0.2, 60)] : null;
// Data from a link or from storage: copies only what is known, keeps numbers in range. Returns null if it is no level at all.
export function readCustom(raw) {
  if (!raw || raw.v !== 1 || !Array.isArray(raw.line) || !Array.isArray(raw.items) || !Array.isArray(raw.goals)) return null;
  const line = raw.line.slice(0, MOST.points).map(p => Array.isArray(p) ? [num(p[0], ...AT, null), num(p[1], ...AT, null)] : [null]); if (line.length < 2 || line.some(p => p.includes(null)) || tangled(floor(line).pts)) return null;
  const items = []; for (const o of raw.items.slice(0, MOST.items)) { const F = o && Object.hasOwn(FIELDS, o.k) && FIELDS[o.k]; if (!F) return null; const x = num(o.x, ...AT, null), y = num(o.y, ...AT, null); if (x === null || y === null) return null; const q = { k: o.k, x, y }; for (const [f, [lo, hi, or]] of Object.entries(F)) q[f] = num(o[f], lo, hi, or); for (const f of FLAGS[o.k] || []) if (o[f]) q[f] = 1; if (o.k === 'block') q.s = ['ice', 'belt'].includes(o.s) ? o.s : 'plain'; if (o.k === 'block' || o.k === 'box') { const a = num(o.a, -180, 180, 0); if (a) q.a = a; } items.push(q); }
  return { v: 1, n: text(raw.n, 40) || 'A level', j: text(raw.j, 140), line, goals: raw.goals.slice(0, MOST.goals).map(rect).filter(Boolean), zone: rect(raw.zone), g: Object.hasOwn(G, raw.g) ? raw.g : 'earth', fit: raw.fit ? 1 : 0, hold: num(raw.hold, 0.5, 3, 0.5), limit: num(raw.limit, 0, 180, 0), max: Math.round(num(raw.max, 0, 60, 0)), items };
}
const box = o => { const w = o.w / 2, h = o.h / 2, a = (o.a || 0) * Math.PI / 180; return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => { const q = rot(a, x, y); return [o.x + q[0], o.y + q[1]]; }); };
const cargo = o => { const soft = o.soft ? { tough: 3 } : {}, up = o.up ? { tilt: 30 } : {}; return o.k === 'crate' ? { k: 'crate', x: o.x, y: o.y, w: o.w, h: o.h, mass: o.m, ...(o.knob ? { knob: true } : {}), ...soft, ...up } : o.k === 'ball' ? { k: 'ball', x: o.x, y: o.y, r: o.r, mass: o.m, ...soft } : o.k === 'egg' ? { k: 'egg', x: o.x, y: o.y, w: 0.36, h: 0.46, mass: o.m, tough: 2.4, friction: 0.5 } : { k: 'bottle', x: o.x, y: o.y, w: 0.3, h: 0.9, mass: o.m, tough: 2.6, tilt: 20, friction: 0.5 }; };
const loose = (o, i) => o.k === 'rock' ? { k: 'stone', x: o.x, y: o.y, r: o.r, mass: o.m, seed: i + 1, look: 'stone' } : o.k === 'box' ? { k: 'box', x: o.x, y: o.y, w: o.w, h: o.h, mass: o.m, look: 'wood', ...(o.a ? { a: o.a * Math.PI / 180 } : {}) } : { k: 'ball', x: o.x, y: o.y, r: o.r, mass: o.m, look: 'wood' };
export function compile(d) {
  const of = (...ks) => d.items.filter(o => ks.includes(o.k)), buttons = of('button').map(o => ({ at: [o.x - o.w / 2, o.y - o.h / 2, o.w, o.h], ...(o.stay ? { latch: true } : {}) }));
  const movers = of('lift', 'press', 'spin', 'gate').map(o => o.k === 'spin' ? { k: 'spin', at: [o.x, o.y], pts: box(o), speed: o.v } : o.k === 'gate' ? { k: 'gate', pts: box(o), to: [o.dx, o.dy], secs: 1.2, button: buttons.length ? buttons.map((_, i) => i) : [-1] } : { k: o.k === 'lift' ? 'cycle' : 'press', pts: box(o), to: [o.dx, o.dy], period: o.p });
  const level = { solids: [floor(d.line), ...of('block').map(o => ({ pts: box(o), ...(o.s === 'ice' ? { friction: 0.03 } : o.s === 'belt' ? { belt: o.v, friction: 0.9 } : {}) }))], cargo: of(...CARGO).map(cargo), props: of(...LOOSE).map(loose), movers, buttons, anchors: of('bolt').map(o => [o.x, o.y]), goals: d.goals, tip: '', quiet: true, custom: true, gravity: G[d.g], hold: d.hold };
  if (d.zone) level.zone = d.zone; if (d.fit) level.fit = 1; if (d.limit) level.limit = d.limit; if (d.max) level.rules = { max: d.max }; level.view = extent(d); return level;
}
// Everything worth seeing, with some air around it.
export function extent(d) {
  const xs = d.line.map(p => p[0]), ys = d.line.map(p => p[1]), L = d.line, put = (x, y) => { xs.push(x); ys.push(y); }; if (L.length > 2 || xs[1] - xs[0] > 4) { xs.shift(); xs.pop(); xs.push(L[0][0] + Math.min(5, (L[1][0] - L[0][0]) * 0.8), L.at(-1)[0] - Math.min(5, (L.at(-1)[0] - L.at(-2)[0]) * 0.8)); } // the ends run on, no need to see all of them
  for (const r of [...d.goals, ...(d.zone ? [d.zone] : [])]) { put(r[0], r[1]); put(r[0] + r[2], r[1] + r[3]); } for (const o of d.items) { const s = o.r || Math.max(o.w || 0, o.h || 0) / 2 || 0.3; put(o.x - s, o.y - s); put(o.x + s, o.y + s); if (o.dx || o.dy) { put(o.x + (o.dx || 0) - s, o.y + (o.dy || 0) - s); put(o.x + (o.dx || 0) + s, o.y + (o.dy || 0) + s); } }
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return [x0 - 0.8, y0 - 0.8, Math.max(x1 + 0.8, x0 + 6), Math.max(y1 + 1, y0 + 4)];
}
// What still has to be put right before the level can be played.
export function problems(d) {
  const L = compile(d), out = []; if (!L.cargo.length) out.push('Add something to deliver.'); if (!d.goals.length) out.push('Add a delivery zone.');
  const hits = L.cargo.some((c, i) => { const rest = { ...L, cargo: L.cargo.filter((_, k) => k !== i), props: [] }; return cargoShapes(c).filter(s => !s.light).some((s, n) => intoLevel({ parts: [s.r ? { id: 1, k: 'w', r: s.r, x: c.x, y: c.y, a: 0 } : { id: 1, k: 'p', pts: s.pts, x: c.x, y: c.y, a: 0 }] }, rest).length); }); if (hits) out.push('The cargo is stuck inside something. Move it into the open.');
  if (L.cargo.length && d.goals.length && L.cargo.every(c => d.goals.some(g => inside([[g[0], g[1]], [g[0] + g[2], g[1]], [g[0] + g[2], g[1] + g[3]], [g[0], g[1] + g[3]]], [c.x, c.y])))) out.push('The cargo already starts in the delivery zone.');
  if (d.items.some(o => o.k === 'gate') && !d.items.some(o => o.k === 'button')) out.push('Add a button that opens the gate.'); return out;
}

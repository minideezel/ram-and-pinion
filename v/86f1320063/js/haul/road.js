// The Long Haul: laying the road. A chapter is one long ground line with everything on it, drawn from left to right with a cursor (x, y). Every stretch starts with a garage on a flat yard.
// frame() turns it into a level as seen from one garage: the sill of its door is 0, 0. So machines are always built and saved at the same place.
import { block, rock } from '../levels/parts.js';
export const YARD = 6, ZONE = [0.4, 0, 4.4, 2.4], r4 = v => Math.round(v * 1e4) / 1e4;
export class Road {
  constructor() { this.x = 0; this.y = 0; this.pts = [[-8, 1.6], [-1.2, 1.6], [-1.2, 0], [0, 0]]; this.skin = [{}, {}, {}]; this.solids = []; this.props = []; this.links = []; this.movers = []; this.buttons = []; this.decks = []; this.winds = []; this.marks = []; this.signs = []; this.jobs = []; this.pits = []; this.water = []; }
  // ---------- the ground ---------- o: { friction, belt }
  to(dx, dy = 0, o = {}) { this.x = r4(this.x + dx); this.y = r4(this.y + dy); this.pts.push([this.x, this.y]); this.skin.push(o); return this; }
  wall(dy) { return this.to(0, dy); }
  arc(w, h, n = 10, o) { const x = this.x, y = this.y; for (let i = 1; i <= n; i++) this.to(x + w * i / n - this.x, y + h * (1 - Math.cos(2 * Math.PI * i / n)) / 2 - this.y, o); return this; } // a bump, or a dip when h is negative
  bumps(n, w, h) { for (let i = 0; i < n; i++) this.arc(w, h); return this; }
  pit(w, d = 1.5) { this.pits.push({ x: this.x, y: this.y, w, d }); return this; } // whoever sinks deeper than d in here has fallen
  gap(w, deep = 1.3, rise = 0) { this.pit(w, deep > 2 ? 1.5 : 0.55); return this.wall(-deep).to(w).wall(deep + rise); } // rise: how much higher the far side is
  ice(dx, dy = 0) { return this.to(dx, dy, { friction: 0.03 }); }
  stretch(name, o) { this.marks.push({ name, x: this.x, y: this.y, ...o }); return this.to(YARD); }
  end(name, o) { this.marks.push({ name, x: this.x, y: this.y, last: true, ...o }); this.to(YARD + 5).wall(3).to(8); return this; }
  // ---------- things on it, measured from the cursor ----------
  sign(text, dx = 0, dy = 1.2) { this.signs.push({ text, x: this.x + dx, y: this.y + dy }); return this; }
  roof(dx, w, gap, h = 1.1) { this.solids.push(block(r4(this.x + dx), r4(this.y + gap), w, h)); return this; }
  shape(pts, o = {}) { this.solids.push({ pts: pts.map(([a, b]) => [r4(this.x + a), r4(this.y + b)]), ...o }); return this; }
  loose(p) { this.props.push({ ...p, x: r4(this.x + p.x), y: r4(this.y + p.y) }); return this.props.length - 1; }
  stones(n, dx, step, r, kg, o = {}) { for (let i = 0; i < n; i++) this.loose(rock(dx + i * step, r + 0.03, r + (i * 7 % 5) * 0.012, kg + i % 4, { seed: i + 1, a: i * 1.3 % 6, friction: 0.7, ...o })); return this; }
  move(m) { const X = this.x, Y = this.y, f = ([a, b]) => [r4(X + a), r4(Y + b)]; this.movers.push({ ...m, pts: m.pts.map(f), ...(m.at ? { at: f(m.at) } : {}), ...(m.deck ? { deck: [...f(m.deck), m.deck[2], m.deck[3]] } : {}) }); return this; }
  button(at, o = {}) { this.buttons.push({ at: [r4(this.x + at[0]), r4(this.y + at[1]), at[2], at[3]], ...o }); return this.buttons.length - 1; }
  ferry(w, trip, secs, wait = 2) { // a platform that takes you across the water 2 seconds after you drive on, and comes back for you
    this.move({ k: 'ferry', to: [trip, 0], secs, wait, deck: [0.15, 0, w, 1.6], pts: [[0.15, -0.35], [w + 0.15, -0.35], [w + 0.15, -0.06], [w + 0.05, 0], [0.25, 0], [0.15, -0.06]] }); this.water.push([this.x + 0.1, this.y - 0.7, w + trip + 0.1]); this.pit(w + trip + 0.3, 1); return this.to(0.1, -0.06).wall(-5.94).to(w + trip + 0.1).wall(5.94).to(0.1, 0.06);
  }
  lift(w, h, secs, wait = 1.6) { this.move({ k: 'ferry', to: [0, h], secs, wait, deck: [0.1, 0, w - 0.1, 1.8], pts: [[0.05, -0.3], [w - 0.05, -0.3], [w - 0.05, -0.05], [w - 0.11, 0], [0.11, 0], [0.05, -0.05]] }); return this.wall(-0.4).to(w).wall(0.4 + h); }
  press(dx, w, phase, o = {}) { return this.move({ k: 'slam', to: [0, -2], period: 3, phase, pts: [[dx, 2.2], [dx + w, 2.2], [dx + w, 5.5], [dx, 5.5]], ...o }); }
  seesaw() { const b = this.loose({ k: 'box', x: 1.9, y: 0.53, w: 5.7, h: 0.1, mass: 40, a: 0.17, look: 'wood' }); this.links.push({ a: null, b, at: [r4(this.x + 1.9), r4(this.y + 0.53)], drag: 12, touch: true }); this.pit(3.8, 0.8); return this.wall(-2.5).to(1.7).to(0.1, 2.92).to(0.2).to(0.1, -2.92).to(1.7).wall(2.5); }
  rope(n, w = 0.5, sag = 0.35, kg = 6) { // a bridge of planks that hang from each other
    const L = n * w * 0.985, X = this.x, Y = this.y, at = i => { const t = i / n; return [X + L * t, Y - 0.05 - sag * 4 * t * (1 - t)]; }; let last = null;
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), k = this.props.length; this.props.push({ k: 'box', x: r4((a[0] + b[0]) / 2), y: r4((a[1] + b[1]) / 2), w: r4(Math.hypot(b[0] - a[0], b[1] - a[1])), h: 0.08, mass: kg, a: Math.atan2(b[1] - a[1], b[0] - a[0]), look: 'wood', friction: 0.8 }); this.links.push({ a: last, b: k, at: a.map(r4), drag: 1 }); last = k; }
    this.links.push({ a: null, b: last, at: at(n).map(r4), drag: 1 }); return this.gap(r4(L), 5);
  }
  deck(w, holds) { this.decks.push({ x: r4(this.x), y: this.y, w, h: 0.14, holds }); return this.gap(w, 5); } // breaks under more than this many kilos
  wind(len, force, on, off, dx = 0) { this.winds.push({ from: this.x + dx, to: this.x + dx + len, force, on, off }); return this; }
  // ---------- work ---------- s: the garage it starts from. Places are measured from the cursor.
  job(k, id, o) { this.jobs.push({ k, id, spot: this.marks.length - 1, ...o }); return this; }
  scrap(id, list, each, o) { list.forEach((p, i) => this.loose({ friction: 0.2, ...p, tag: `${id}.${i}`, coins: Math.max(1, Math.round(p.mass * each)) })); return this.job('scrap', id, { each, n: list.length, x: this.x + list[0].x, y: this.y + list[0].y, ...o }); }
}
const made = new Map(); export const lay = (ch, f) => { if (!made.has(ch)) { const r = new Road(); f(r); made.set(ch, r); } return made.get(ch); };
// The road as a level, seen from garage `spot`. j: the journey (which jobs are done, what has been picked up, where the crate stands).
export function frame(R, spot, j, o = {}) {
  const m = R.marks[spot], n = R.marks[spot + 1], f = ([a, b]) => [r4(a - m.x), r4(b - m.y)], rect = ([a, b, w, h]) => [...f([a, b]), w, h], done = id => !!j?.done[id];
  const all = R.pts, low = Math.min(...all.map(p => p[1])) - 30, a = all[0], b = all.at(-1), pts = [[a[0] - 40, a[1]], ...all, [b[0] + 40, b[1]], [b[0] + 40, low], [a[0] - 40, low]], ground = { pts: pts.map(f), edges: [{}, ...R.skin, {}, {}, {}, {}] };
  const keep = R.props.map((p, i) => i).filter(i => !p4(R.props[i]) || !j?.got.includes(R.props[i].tag)), at = new Map(keep.map((i, k) => [i, k])), bridges = R.jobs.filter(q => q.k === 'bridge' && done(q.id)).map(q => ({ ...block(q.x, q.y - 0.16, q.w, 0.16), look: 'plank' }));
  const ys = all.filter(p => p[0] > m.x - 2 && p[0] < (n || { x: m.x + 14 }).x + YARD).map(p => p[1] - m.y), gate = q => !(q.job && done(q.job));
  const job = j?.crate && R.jobs.find(q => q.id === j.crate.id), cm = job && R.marks[j.crate.spot], put = job && (j.crate.spot === spot && j.crate.at || [cm.x - m.x + 5.25, cm.y - m.y + job.box.h / 2 + 0.005]);
  return { id: 'road', road: true, breaks: !!o.breaks, spot, quiet: true, goals: [], view: [-1.6, Math.min(-0.8, Math.min(...ys.filter(y => y > -9)) - 0.6), (n || { x: m.x + 9 }).x - m.x + 4, Math.max(5, Math.max(...ys) + 3)], ...(m.last && !o.done ? { zone: [1, 0, 2.5, 1.5], zoneName: 'Container', boxed: true } : { zone: ZONE }), ...(o.tools ? { tools: o.tools } : {}), tip: '',
    solids: [ground, ...[...R.solids, ...bridges].map(q => ({ ...q, pts: q.pts.map(f) }))], check: [block(-1, -2, 12, 2), block(-9, -2, 7.8, 3.6)].slice(0, spot ? 1 : 2), 
    props: keep.map(i => { const p = R.props[i], q = f([p.x, p.y]); return { ...p, x: q[0], y: q[1] }; }), links: R.links.map(l => ({ ...l, a: l.a == null ? null : at.get(l.a), b: at.get(l.b), at: f(l.at) })),
    movers: R.movers.filter(gate).map(q => ({ ...q, pts: q.pts.map(f), ...(q.at ? { at: f(q.at) } : {}), ...(q.deck ? { deck: rect(q.deck) } : {}) })), buttons: R.buttons.map(q => ({ ...q, at: rect(q.at) })), decks: R.decks.map(q => { const [x, y] = f([q.x, q.y]); return { ...q, x, y }; }), winds: R.winds.map(w => ({ ...w, from: w.from - m.x, to: w.to - m.x })),
    cargo: job ? [{ k: 'crate', ...job.box, x: put[0], y: put[1] }] : [], marks: R.marks.map(q => { const [x, y] = f([q.x, q.y]); return { ...q, x, y }; }), signs: R.signs.map(q => { const [x, y] = f([q.x, q.y]); return { ...q, x, y }; }), jobs: R.jobs.map(q => { const c = { ...q }; if (q.x != null) [c.x, c.y] = f([q.x, q.y]); return c; }), water: R.water.map(([x, y, w]) => [...f([x, y]), w]), pits: R.pits.map(q => { const [x, y] = f([q.x, q.y]); return { ...q, x, y }; }) };
}
const p4 = p => p.tag != null; // loose things that are worth money are gone once they are paid for

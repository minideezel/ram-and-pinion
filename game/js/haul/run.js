// The Long Haul: one drive. Wraps the running world and notices what matters for the journey: garages, jobs, falls, parts that tore off. No screens in here, the tests use it too.
import { createSim, HZ } from '../sim.js'; import * as M from '../model.js'; import { frame, YARD } from './road.js'; import * as J from './journey.js';
export const crewOf = d => { // "you": the heaviest group of parts that hang together
  const up = new Map(d.parts.map(p => [p.id, p.id])), find = i => { while (up.get(i) !== i) i = up.get(i); return i; }, tie = (a, b) => { if (a && b) up.set(find(a), find(b)); }; for (const j of d.joints) for (const e of j.at.slice(1)) tie(j.at[0].p, e.p); for (const c of d.cyls) tie(c.a.p, c.b.p);
  const sum = new Map(); for (const p of d.parts) sum.set(find(p.id), (sum.get(find(p.id)) || 0) + M.partMass(p)); const top = [...sum].sort((a, b) => b[1] - a[1])[0]?.[0]; return d.parts.filter(p => find(p.id) === top);
};
export class Run {
  // R: the road, j: the journey (it is changed as you earn), o: what the chapter allows, watch: only looking, nothing is earned
  constructor(B, R, j, o = {}, watch = null) { this.R = R; this.j = j; this.watch = !!watch; this.level = frame(R, j.spot, j, o); this.d = watch || M.clone(j.d); this.sim = createSim(B, this.level, this.d); this.crew = crewOf(this.d); this.mass = this.crew.map(M.partMass); this.sum = this.mass.reduce((a, b) => a + b, 0) || 1; this.events = []; this.n = 0; this.torn = 0; this.down = 0; this.fell = false; this.at = j.spot; this.best = 0; this.low = Math.min(...this.level.solids[0].pts.slice(1, -3).map(p => p[1])) - 3; this.jobs = this.level.jobs; this.lying = 0; this.moved = 0; this.look(true); }
  say(k, o = {}) { this.events.push({ k, ...o }); }
  step() { this.sim.step(); if (++this.n % 6 === 0) this.look(); }
  yard(m, x, y, before = 0) { return x > m.x - before && x < m.x + YARD + 0.8 && Math.abs(y - m.y - 0.8) < 1.8; }
  look(first) {
    const { sim, level, j } = this; let x = 0, y = 0; this.crew.forEach((p, i) => { const q = sim.part(p.id); x += q.x * this.mass[i]; y += q.y * this.mass[i]; }); this.x = x / this.sum; this.y = y / this.sum; if (first || this.fell) return;
    if (this.x > this.best + 0.05) { this.best = this.x; this.moved = sim.t; }
    while (this.torn < sim.torn.length) this.say('torn', { id: sim.torn[this.torn++] }); const down = sim.decks.filter(q => q.down).length; if (down > this.down) { this.down = down; this.say('deck'); }
    this.deep = level.pits.some(p => this.x > p.x - 0.3 && this.x < p.x + p.w + 0.3 && this.y < p.y - p.d) ? (this.deep || 0) + 0.05 : 0; if (this.deep > 0.6 || this.y < this.low) { this.fell = true; this.say('fell'); return; }
    const m = level.marks.findIndex(q => this.x > q.x + 1.8 && this.x < q.x + YARD + 0.5 && Math.abs(this.y - q.y - 0.8) < 1.8), here = m >= 0;
    if (here && m !== this.at) { const back = m < this.at; this.at = m; if (this.watch) this.say('end'); else this.say('arrive', { spot: m, back, coins: J.reach(j, m, level.marks[m - 1]?.pay || 0), weigh: this.weigh(m) }); }
    if (!this.watch) this.work(here ? m : -1);
  }
  weigh(m) { let n = 0; for (const q of this.jobs) if (q.k === 'weigh' && q.spot === m && !this.j.done[q.id] && M.designMass(this.d) <= q.max) { const c = J.finishJob(this.j, q.id, q.pay); n += c; this.say('job', { job: q, coins: c }); } return n; }
  work(here) {
    const { sim, level, j } = this;
    for (const q of this.jobs) {
      if (j.done[q.id]) continue;
      if (q.k === 'button' && sim.buttons[q.button]) { if (q.gift) J.gift(j, q.gift); const c = J.finishJob(j, q.id, q.pay || 0); this.say('job', { job: q, coins: c }); }
      if (q.k === 'bridge') { const id = this.plank(q); if (!id) this.lying = 0; else if ((this.lying += 0.05) > 0.9) { J.leave(j, id); const c = J.finishJob(j, q.id, q.pay); this.say('job', { job: q, coins: c }); } }
    }
    if (here >= 0) level.props.forEach((p, i) => { if (!p.tag || j.got.includes(p.tag) || this.got?.has(p.tag)) return; const q = sim.prop(i), m = level.marks[here]; if (this.yard(m, q.x, q.y, 1) && (here > 0 || q.y < 1.5 || q.x > -1)) { const c = J.collect(j, p.tag, p.coins); if (c) this.say('scrap', { coins: c, mass: p.mass, x: q.x, y: q.y }); } });
    const c = j.crate; if (c && here >= 0 && level.cargo.length) { const q = sim.cargo(0), job = this.jobs.find(o => o.id === c.id); if (this.yard(level.marks[here], q.x, q.y, 1.5) && here > c.spot) { const whole = this.whole(job), steps = here - c.spot; let n = 0; for (let k = 0; k < steps; k++) n += Math.round(job.pay * whole); c.spot = here; delete c.at; j.coins += n; j.earned += n; const last = here >= job.to; if (last) { j.done[job.id] = 1; j.crate = null; } this.say('crate', { job, coins: n, last, whole }); } }
  }
  whole(job) { const k = this.sim.knocks[0]; return !job.box.tough || !k ? 1 : Math.max(0.1, 1 - k.sum * (job.harm || 0.05)); } // what a load of glass is still worth, 1 = not a scratch
  plank(q) { // a plate that is not attached to you and lies across the hole
    for (const p of this.d.parts) { if (p.k !== 'p' || this.crew.includes(p)) continue; if (this.d.joints.some(o => !this.sim.gone.has(o.id) && o.at.some(e => e.p === p.id))) continue; const w = this.sim.part(p.id), e = p.pts.map(a => M.toWorld(w, a)), xs = e.map(a => a[0]), ys = e.map(a => a[1]); if (Math.min(...xs) < q.x - 0.02 && Math.max(...xs) > q.x + q.w + 0.02 && Math.min(...ys) > q.y - 0.4 && Math.max(...ys) < q.y + 0.5) return p.id; } return 0;
  }
  togo() { const n = this.level.marks[this.at + 1]; return n ? Math.max(0, n.x + 1.8 - this.x) : 0; }
  end() { this.sim.destroy(); }
}
export { HZ };

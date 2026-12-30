// Building: tools, gestures, selection, undo. Knows nothing about the page around it except the hooks it is given.
import * as M from './model.js'; import * as P from './pose.js'; import { C, dot, diamond, cylinder, label, magnet } from './render.js';
const WORD = { motor: 'motor', cyl: 'cylinder', magnet: 'magnet' };
const SNAP = 0.05, snap = v => Math.round(v / SNAP) * SNAP, snapQ = q => [snap(q[0]), snap(q[1])];

export class Editor {
  constructor(view, on) { this.view = view; this.on = on; this.tool = 'pose'; this.layer = 1; this.sel = null; this.undoStack = []; this.redoStack = []; this.act = null; this.r = 0.3; this.s = 0.4; this.bad = new Set(); }
  load(level, design) { this.level = level; this.d = design; this.last = JSON.stringify(design); this.undoStack = []; this.redoStack = []; this.sel = null; this.act = null; this.tool = design.parts.length ? 'pose' : 'plate'; this.check(); }

  // ---------- history ----------
  commit() { M.fitCyls(this.d); const now = JSON.stringify(this.d, (k, v) => typeof v === 'number' ? +v.toFixed(5) : v); this.d = JSON.parse(now); if (now === this.last) { this.check(); return; } this.undoStack.push(this.last); if (this.undoStack.length > 120) this.undoStack.shift(); this.redoStack = []; this.last = now; this.check(); this.on.change(); }
  replace(d) { this.d = d; this.sel = null; this.commit(); }
  #swap(from, to) { if (!from.length) return; to.push(this.last); this.last = from.pop(); this.d = JSON.parse(this.last); if (this.sel && !this.selected()) this.sel = null; this.check(); this.on.change(); }
  undo() { this.#swap(this.undoStack, this.redoStack); } redo() { this.#swap(this.redoStack, this.undoStack); }
  cancel() { if (this.act) { this.d = JSON.parse(this.last); this.act = null; if (this.sel && !this.selected()) this.sel = null; this.check(); } }
  check() { this.outside = M.outsideZone(this.d, M.zonesOf(this.level)); this.clash = M.overlaps(this.d); this.inside = this.level.id ? M.intoLevel(this.d, this.level) : []; this.breaks = M.ruleBreaks(this.level, this.d); this.bad = new Set([...this.outside, ...this.inside, ...this.clash.flat()]); }

  // ---------- lookups ----------
  selected() { const s = this.sel; return !s ? null : s.t === 'part' ? M.partOf(this.d, s.id) : s.t === 'joint' ? this.d.joints.find(j => j.id === s.id) : this.d.cyls.find(c => c.id === s.id); }
  select(t, id) { this.sel = t ? { t, id } : null; this.on.select(); }
  px(n) { return n / this.view.z; }
  order() { return [...this.d.parts].map((p, i) => [p, p.l * 1000 + (p.k === 'w' ? 500 : 0) + i]).sort((a, b) => b[1] - a[1]).map(a => a[0]); } // top first
  partsAt(q, pad = 0) { return this.order().filter(p => M.contains(p, q, pad)); }
  partAt(q) { const s = this.sel?.t === 'part' && this.selected(); return s && M.contains(s, q) ? s : this.partsAt(q)[0] || this.partsAt(q, this.px(9))[0]; } // the selected part can be grabbed through whatever covers it
  under(q, ok = () => true) { const all = this.partsAt(q).filter(ok), i = this.sel?.t === 'part' ? all.findIndex(p => p.id === this.sel.id) : -1; return all[(i + 1) % all.length]; } // tap again for the part underneath
  jointAt(q, r = 15) { return this.d.joints.map(j => [j, M.dist(M.jointPos(this.d, j), q)]).filter(a => a[1] < Math.max(this.px(r), 0.05)).sort((a, b) => a[1] - b[1])[0]?.[0]; }
  boltAt(q) { return (this.level.anchors || []).find(a => M.dist(a, q) < Math.max(this.px(20), 0.12)); }
  cylAt(q) { return this.d.cyls.find(c => M.segDist(q, M.endPos(this.d, c.a), M.endPos(this.d, c.b)) < Math.max(this.px(10), 0.07)); }
  room(kind) { // is there one of these left to use?
    const no = M.roomFor(this.level, this.d, kind); if (no) { this.on.toast(no); return false; }
    if (this.d.parts.length >= M.LIMITS.parts) { this.on.toast(`${M.LIMITS.parts} parts is the most a machine can have.`); return false; } return true;
  }
  nextLever(from = [1, 2, 3]) { const used = new Set([...this.d.cyls, ...this.d.joints.filter(j => j.k === 'motor'), ...this.d.parts.filter(M.isMagnet)].filter(x => x.mode === 'live').map(x => x.lever)); return from.find(i => !used.has(i)) ?? 3; }
  handles() { // draggable points for the current selection
    const s = this.selected(), out = []; if (!s) return out;
    if (this.sel.t === 'part' && s.k === 'p' && !M.isMagnet(s) && this.tool === 'plate') { const w = M.worldPts(s); w.forEach((q, i) => out.push({ k: 'corner', i, q })); if (w.length < Math.min(M.LIMITS.corners, this.level.kit?.corners ?? 99)) w.forEach((a, i) => { const b = w[(i + 1) % w.length]; if (M.dist(a, b) > this.px(44)) out.push({ k: 'mid', i, q: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }); }); }
    if (this.sel.t === 'part' && s.k === 'w' && this.tool === 'wheel') out.push({ k: 'radius', q: [s.x + s.r * Math.SQRT1_2, s.y + s.r * Math.SQRT1_2] });
    if (this.sel.t === 'part' && M.isMagnet(s) && this.tool === 'magnet') out.push({ k: 'size', q: M.toWorld(s, [s.pts[2][0] + this.px(11), s.pts[2][1] + this.px(5)]) }); // beside the corner, or it would hide a small magnet
    const t = this.turner(); if (t) out.push({ k: 'turn', side: t.side, q: t.q });
    if (this.sel.t === 'cyl' && this.tool === 'pose') out.push({ k: 'end', e: 'a', q: M.endPos(this.d, s.a) }, { k: 'end', e: 'b', q: M.endPos(this.d, s.b) });
    if (this.sel.t === 'joint' && ['pose', 'pin', 'weld', 'motor'].includes(this.tool)) out.push({ k: 'joint', q: M.jointPos(this.d, s) });
    return out;
  }
  turner() { // the handle that turns a loose plate: on a short stem, fixed to the plate, so it goes round with it
    const s = this.selected(); if (this.sel?.t !== 'part' || !(this.tool === 'pose' || (this.tool === 'magnet' && M.isMagnet(s))) || s.k !== 'p' || s.hold || this.linked(s.id)) return null; const n = s.pts.length, at = (y, side) => { const r = M.rot(s.a, 0, y * side); return [s.x + r[0], s.y + r[1]]; };
    const on = side => { let y = 0; s.pts.forEach((a, i) => { const b = s.pts[(i + 1) % n]; if ((a[0] <= 0) !== (b[0] <= 0)) y = Math.max(y, side * (a[1] - a[0] * (b[1] - a[1]) / (b[0] - a[0]))); }); return { side, base: at(y, side), q: at(y + this.px(34), side) }; };
    if (this.act?.k === 'turn') return on(this.act.side); const free = q => { const [x, y] = this.view.toScreen(q); return x > 84 && x < this.view.w - 232 && y > 62 && y < this.view.h - 40; }, up = on(1), down = on(-1); return free(up.q) || !free(down.q) ? up : down; // on the other side if a button would cover it
  }
  linked(id) { return this.d.joints.some(j => j.at.some(e => e.p === id)) || this.d.cyls.some(c => c.a.p === id || c.b.p === id); }

  // ---------- gestures (q = world point) ----------
  down(q) {
    const near = this.handles().map(h => [h, M.dist(h.q, q)]).filter(a => a[1] < this.px(22)).sort((a, b) => a[1] - b[1] || 0)[0]?.[0];
    if (near) { this.act = { ...near, from: q }; if (near.k === 'turn') { const s = this.selected(); this.act.off = s.a - Math.atan2(s.x - q[0], q[1] - s.y); } if (near.k === 'mid') { const p = this.selected(); p.pts.splice(near.i + 1, 0, M.toLocal(p, near.q)); this.act = { k: 'corner', i: near.i + 1, from: q, moved: true, flat: true }; } return; }
    const t = this.tool; this.act = { k: 'tap', from: q, tool: t };
    const hung = t === 'pose' && this.level.road && this.on.crate?.at(q); if (hung) { this.act = { k: 'crate', from: q, off: hung }; return; } // the crate you take along hangs on the garage crane
    if (t === 'pose') { const p = this.partAt(q); if (p) this.act = { k: 'drag', id: p.id, local: M.toLocal(p, q), from: q }; else this.act = { k: 'pan', from: q }; }
    if (t === 'plate') this.act = { k: 'rect', from: q, a: snapQ(q), b: snapQ(q) };
    if (t === 'wheel') this.act = { k: 'wheel', from: q, c: this.snapWheel(q), r: this.r };
    if (t === 'magnet') this.act = { k: 'magnet', from: q, c: snapQ(q), s: this.s };
    if (t === 'cylinder') { const s = this.grip(q); this.act = s ? { k: 'cyl', from: q, s, b: q } : { k: 'tap', from: q, tool: t, empty: true }; }
  }
  snapWheel(q) { const j = this.jointAt(q); return j ? M.jointPos(this.d, j) : snapQ(q); }
  grip(q, not) { const b = this.boltAt(q); if (b && not !== 0) return { p: null, q: b, id: 0 }; const p = [...this.partsAt(q), ...this.partsAt(q, this.px(9))].find(x => x.id !== not); if (!p) return null; const s = snapQ(q); return { p, q: M.contains(p, s) ? s : q, id: p.id }; }
  move(q) {
    const a = this.act; if (!a) return; if (!a.moved && M.dist(a.from, q) < this.px(5)) return; a.moved = true; const s = this.selected();
    if (a.k === 'pan') { this.view.x -= q[0] - a.from[0]; this.view.y -= q[1] - a.from[1]; }
    if (a.k === 'drag') { const r = P.drag(this.d, a.id, a.local, q); if ((r === 'bolted' || r === 'held') && !a.told) { a.told = true; this.on.toast(r === 'held' ? 'That part is held still. Turn it off in its settings to move it.' : 'That part is welded to the level.'); } this.check(); }
    if (a.k === 'crate') this.on.crate.to(q[0] - a.off[0], q[1] - a.off[1]);
    if (a.k === 'corner') { s.pts[a.i] = M.toLocal(s, snapQ(q)); a.tangled = M.tangled(s.pts) || Math.abs(M.area2(s.pts)) < 0.008; a.flat = s.pts.length > 3 && this.offLine(s, a.i) < this.px(8); }
    if (a.k === 'radius') { s.r = Math.min(M.LIMITS.wheel[1], Math.max(M.LIMITS.wheel[0], snap(M.dist([s.x, s.y], q)))); this.r = s.r; }
    if (a.k === 'size') { this.s = this.wide(2 * (M.toLocal(s, q)[0] - this.px(11))); s.pts = M.magnetPts(this.s); }
    if (a.k === 'turn') { const step = Math.PI / 36, to = Math.round((Math.atan2(s.x - q[0], q[1] - s.y) + a.off) / step) * step; s.a = Math.atan2(Math.sin(to), Math.cos(to)); }
    if (a.k === 'joint' || a.k === 'end') this.reanchor(a, s, q);
    if (a.k === 'rect') a.b = snapQ(q);
    if (a.k === 'wheel') a.r = Math.min(M.LIMITS.wheel[1], Math.max(M.LIMITS.wheel[0], snap(M.dist(a.c, q))));
    if (a.k === 'magnet') a.s = this.wide(2 * M.dist(a.c, q));
    if (a.k === 'cyl') a.b = q;
    if (['corner', 'size', 'radius', 'turn', 'joint', 'end'].includes(a.k) && !a.tangled) this.check(); // red goes away the moment it is right, not when the finger lifts
  }
  wide(s) { return +Math.min(M.LIMITS.magnet[1], Math.max(M.LIMITS.magnet[0], snap(s))).toFixed(2); }
  offLine(p, i) { const n = p.pts.length, a = p.pts[(i + n - 1) % n], b = p.pts[(i + 1) % n], c = p.pts[i], L = M.dist(a, b) || 1, t = ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / L / L; if (M.dist(c, a) < 0.02 || M.dist(c, b) < 0.02) return 0; return t > 0 && t < 1 ? M.segDist(c, a, b) : 1e9; }
  reanchor(a, s, q) {
    if (a.k === 'joint') { // slide the pin along its parts; a wheel follows its own axle
      const ps = s.at.map(e => M.partOf(this.d, e.p)); if (ps.some(p => !p || (p.k === 'w' && p.hold))) return; const plates = ps.filter(p => p.k === 'p'); if (!plates.length || !plates.every(p => M.contains(p, q))) return;
      s.at = s.at.map((e, i) => { const p = ps[i]; if (p.k === 'w' && Math.hypot(e.x, e.y) < 1e-6) { p.x = q[0]; p.y = q[1]; return e; } return M.endAt(this.d, p, q); });
    } else { const other = a.e === 'a' ? s.b : s.a, hit = this.grip(q, other.p); if (hit) { s[a.e] = M.endAt(this.d, hit.p, hit.q); this.fitCyl(s); } }
  }
  fitCyl(c) { const L = M.cylLen(this.d, c); if (L < c.len) c.len = Math.max(M.LIMITS.len[0], L); else if (L > M.reach(c)) c.len = L / (1 + M.STROKE); } // while an end is being moved
  up(q) {
    const a = this.act; this.act = null; if (!a) return; const tapped = !a.moved, s = this.selected();
    if (a.k === 'crate') { if (tapped) this.tapSelect(q); else this.on.crate.done(); return; }
    if (a.k === 'corner') { if (a.tangled) { this.d = JSON.parse(this.last); this.on.toast('Edges cannot cross.'); } else { if (a.flat) s.pts.splice(a.i, 1); this.reshaped(); } this.commit(); return; }
    if (a.k === 'size') { if (!tapped) { this.reshaped(); this.commit(); } return; }
    if (['radius', 'turn', 'end', 'joint'].includes(a.k)) { if (!tapped) { P.settle(this.d); this.commit(); } else if (this.tool === 'pose') this.tapSelect(q); else this.tapTool(this.tool, q); return; }
    if (a.k === 'pan' || a.k === 'drag') { if (tapped) this.tapSelect(q); else if (a.k === 'drag') this.commit(); return; }
    if (a.k === 'rect') {
      const [x0, x1] = [a.a[0], a.b[0]].sort((m, n) => m - n), [y0, y1] = [a.a[1], a.b[1]].sort((m, n) => m - n);
      if (tapped || x1 - x0 < 0.09 || y1 - y0 < 0.09) { const p = this.under(q, p => p.k === 'p') || this.partsAt(q, this.px(9)).find(p => p.k === 'p'); this.select(p && 'part', p?.id); if (!p && !tapped) this.on.toast('Drag further to make a plate.'); return; }
      if (!this.room('plate')) return; const p = M.addPlate(this.d, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { l: this.layer }); this.commit(); this.select('part', p.id); return;
    }
    if (a.k === 'wheel') {
      if (tapped) { const w = this.partsAt(q).find(p => p.k === 'w'); if (w) { this.select('part', w.id); return; } }
      if (!this.room('wheel')) return; const on = this.partsAt(a.c).find(p => p.k === 'p'), w = M.addWheel(this.d, a.c[0], a.c[1], a.r, { l: this.layer }); this.r = a.r; if (on) M.addJoint(this.d, 'pin', a.c, [on, w]); else this.on.toast('This wheel is loose. Put a plate over its middle and pin it.'); this.commit(); this.select('part', w.id); return;
    }
    if (a.k === 'magnet') {
      if (tapped) { const m = this.under(q, M.isMagnet); if (m) { this.select('part', m.id); return; } }
      if (!this.room('magnet')) return; const on = this.partsAt(a.c).find(p => p.k === 'p'), m = M.addMagnet(this.d, a.c[0], a.c[1], a.s, { ...M.freshMagnet(this.level), l: this.layer, lever: this.nextLever([3, 2, 1]) }); this.s = a.s; if (on) M.addJoint(this.d, 'weld', a.c, [on, m]);
      this.on.toast(on ? 'Welded on. Tap the weld with Pin if it should hang and swing.' : 'This magnet is loose. Weld it to a part, or pin it so it hangs.'); this.commit(); this.select('part', m.id); return;
    }
    if (a.k === 'cyl') {
      const e = !tapped && this.grip(q, a.s.id); if (tapped) { const c = this.cylAt(q); if (c) this.select('cyl', c.id); else this.on.toast('Drag from one part to another.'); return; } if (!e) { this.on.toast('End the cylinder on another part or a blue bolt.'); return; }
      const L = M.dist(a.s.q, e.q); if (L < M.LIMITS.len[0]) { this.on.toast('Too short. A cylinder needs at least 25 cm.'); return; } if (!this.room('cyl')) return; const top = M.maxLen(this.level); if (L > top * (1 + M.STROKE)) { this.on.toast(`Too far apart. A cylinder reaches ${(top * (1 + M.STROKE)).toFixed(1)} m at most here.`); return; }
      const c = M.addCyl(this.d, a.s.q, a.s.p, e.q, e.p, { ...M.freshCyl(this.level), len: Math.min(top, L), lever: this.nextLever(), l: Math.max(a.s.p?.l ?? 0, e.p?.l ?? 0) }); this.commit(); this.select('cyl', c.id); return;
    }
    if (a.k === 'tap') this.tapTool(a.tool, q);
  }
  // Each tap on the same spot steps through what is stacked there: pin, cylinder, then parts from the top down.
  tapSelect(q) {
    const j = this.jointAt(q, 11), c = this.cylAt(q), ps = this.partsAt(q), all = [...(j ? [['joint', j.id]] : []), ...(c ? [['cyl', c.id]] : []), ...(ps.length ? ps : this.partsAt(q, this.px(9)).slice(0, 1)).map(p => ['part', p.id])], i = all.findIndex(([t, id]) => this.sel?.t === t && this.sel.id === id), n = all[(i + 1) % all.length]; this.select(n?.[0], n?.[1]);
  }
  tapTool(tool, q) {
    if (tool === 'cylinder') { const c = this.cylAt(q); if (c) this.select('cyl', c.id); else this.on.toast('Start the cylinder on a part or a blue bolt.'); return; }
    if (!['pin', 'weld', 'motor'].includes(tool)) return;
    const j = this.jointAt(q, 20); if (j) { if (j.k !== tool && !this.convert(j, tool)) return; this.commit(); this.select('joint', j.id); return; }
    let ps = [...new Set([...this.partsAt(q), ...this.partsAt(q, this.px(5))])]; const bolt = this.boltAt(q), w = ps.find(p => p.k === 'w'); if (w && M.dist([w.x, w.y], q) < Math.max(0.1, this.px(16))) { q = [w.x, w.y]; ps = ps.filter(p => M.contains(p, q)); } if (bolt) { q = bolt; ps = [null, ...this.partsAt(q)]; }
    if (ps.length < 2) { this.on.toast(ps.length ? 'Only one part here. Overlap two parts, then tap where they meet.' : 'Tap where two parts overlap.'); return; }
    const s = snapQ(q); if (!bolt && !(w && q[0] === w.x) && ps.every(p => M.contains(p, s))) q = s;
    if (tool === 'motor') { if (!this.room('motor')) return; ps = ps.slice(0, 2); }
    ps.sort((a, b) => (a ? M.partMass(a) * (a.k === 'w' ? 0.01 : 1) : 1e9) < (b ? M.partMass(b) * (b.k === 'w' ? 0.01 : 1) : 1e9) ? 1 : -1); // heavier part first: it is the one that stays put
    const n = M.addJoint(this.d, tool, q, ps, tool === 'motor' ? M.freshMotor(this.level) : {}); this.commit(); this.select('joint', n.id);
  }
  convert(j, k) { if (j.k === k) return true; if (k === 'motor') { if (j.at.length > 2) { this.on.toast('A motor can only drive two parts. This pin holds more.'); return false; } if (!this.room('motor')) return false; Object.assign(j, { ...M.freshMotor(this.level), k }); } else { for (const f of Object.keys(M.DEFAULT_MOTOR)) delete j[f]; j.k = k; } return true; }
  // change one setting of the selected thing; done = finger lifted, so it becomes one undo step
  set(f, done = true) { const s = this.selected(); if (!s) return; f(s); if (done) this.commit(); else this.check(); }
  // Sets how long a cylinder is, and lets the machine follow. If its parts cannot go that far (held still, or built that way), it gets as close as they allow. Returns why, or null.
  resize(c, v) {
    const d = this.d, was = c.len, spot = () => d.parts.map(p => [p.x, p.y, p.a]), go = list => d.parts.forEach((p, i) => { [p.x, p.y, p.a] = list[i]; });
    const loose = () => Math.max(0, ...d.joints.flatMap(j => j.at.slice(1).map(e => M.dist(M.endPos(d, j.at[0]), M.endPos(d, e)))), ...d.cyls.map(q => { const L = M.cylLen(d, q); return Math.max(q.len - L, L - M.reach(q)); })), slack = Math.max(0.002, loose());
    const start = spot(), fits = to => { go(start); c.len = to; const L = M.cylLen(d, c), want = Math.min(M.reach(c), Math.max(to, L)); if (want !== L) P.stretch(d, c.id, want); return loose() <= slack; };
    if (!fits(v)) { let lo = 0, hi = 1, best = null; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (fits(was + (v - was) * m)) { lo = m; best = spot(); } else hi = m; } go(best || start); const L = M.cylLen(d, c); c.len = Math.min(L, Math.max(L / (1 + M.STROKE), v)); }
    this.check(); const off = v - c.len; if (Math.abs(off) < 0.006) return null; const held = P.component(d, c.a.p || c.b.p).ids, still = d.parts.some(p => p.hold && held.has(p.id));
    return `It cannot get ${off > 0 ? 'longer' : 'shorter'}: ${still ? 'the parts on it are held still. Release one of them first.' : `its parts cannot move ${off > 0 ? 'further apart' : 'closer together'}.`}`;
  }
  remove() { const s = this.sel; if (!s) return; if (s.t === 'part') M.removePart(this.d, s.id); else if (s.t === 'joint') this.d.joints = this.d.joints.filter(j => j.id !== s.id); else this.d.cyls = this.d.cyls.filter(c => c.id !== s.id); this.select(null); this.commit(); }
  // ---------- settings from one motor, cylinder or magnet to another ----------
  gear() { const s = this.selected(), t = this.sel?.t; return !s ? null : t === 'cyl' ? 'cyl' : t === 'joint' ? (s.k === 'motor' ? 'motor' : null) : M.isMagnet(s) ? 'magnet' : null; } // which kind with settings is selected
  same(kind) { return kind === 'cyl' ? this.d.cyls : kind === 'motor' ? this.d.joints.filter(j => j.k === 'motor') : this.d.parts.filter(M.isMagnet); }
  differs(x, kind, s) { return JSON.stringify(M.settingsOf(kind, M.giveSettings(this.level, kind, M.clone(x), s))) !== JSON.stringify(M.settingsOf(kind, x)); }
  copySet() { const kind = this.gear(); if (!kind) return false; this.clip = { kind, s: M.settingsOf(kind, this.selected()) }; this.on.toast(`Settings copied. Now select another ${WORD[kind]} and paste them.`); return true; }
  canPaste() { const kind = this.gear(); return !!kind && this.clip?.kind === kind && this.differs(this.selected(), kind, this.clip.s); }
  pasteSet() { const kind = this.gear(), c = this.clip; if (!kind || !c?.s) { this.on.toast(c?.s ? `Select a ${WORD[c.kind]} to paste these settings.` : 'Copy the settings of a motor, cylinder or magnet first.'); return; } if (c.kind !== kind) { this.on.toast(`These settings are from a ${WORD[c.kind]}. They do not fit a ${WORD[kind]}.`); return; } this.#give([this.selected()], kind, c.s); this.on.toast('Settings pasted.'); }
  spread() { const kind = this.gear(); if (!kind) return; const all = this.same(kind), s = M.settingsOf(kind, this.selected()); this.#give(all, kind, s); this.on.toast(`All ${all.length} ${WORD[kind]}s have the same settings now.`); }
  #give(list, kind, s) { for (const x of list) M.giveSettings(this.level, kind, x, s); if (kind === 'magnet') this.reshaped(); this.commit(); }
  // Copy and paste as on any computer: a part comes out as a new one, a motor or cylinder passes on its settings.
  pick() { const s = this.selected(); if (!s) return false; if (this.sel.t !== 'part') return this.copySet(); this.clip = { part: M.clone(s) }; this.on.toast('Copied.'); return true; }
  put() {
    const c = this.clip, p = c?.part; if (!p) { this.pasteSet(); return; } if (!this.room(M.kindOf(p))) return; const [x, y] = this.view.toScreen([p.x + 0.2, p.y + 0.2]); if (x < 90 || y < 60 || x > this.view.w - 20 || y > this.view.h - 20) { const m = snapQ([this.view.x, this.view.y]); p.x = m[0] - 0.2; p.y = m[1] - 0.2; } // from another level it may be far away: into the middle then
    this.#add(p); c.part = M.clone(this.selected());
  }

  // ---------- by keyboard ----------
  crew() { // the selected thing with everything attached to it, or null if that cannot move as a whole
    const s = this.sel, x = this.selected(), id = !x ? 0 : s.t === 'part' ? x.id : s.t === 'joint' ? x.at.find(e => e.p)?.p : x.a.p || x.b.p; if (!id) return null; const { ids, bolted } = P.component(this.d, id), all = this.d.parts.filter(p => ids.has(p.id));
    if (bolted || all.some(p => p.hold)) { this.on.toast(bolted ? 'It is attached to the level. Drag it to pose it.' : 'A part of it is held still. Release that first.'); return null; } return all;
  }
  nudge(dx, dy) { if (!this.sel) return false; for (const p of this.crew() || []) { p.x += dx; p.y += dy; } this.check(); return true; }
  rotate(by) {
    const s = this.selected(), all = s && this.crew(); if (!all) return; const c = this.sel.t === 'part' ? [s.x, s.y] : this.sel.t === 'joint' ? M.jointPos(this.d, s) : M.endPos(this.d, s.a); if (all.length === 1) by = Math.round((s.a + by) / by) * by - s.a;
    for (const p of all) { const r = M.rot(by, p.x - c[0], p.y - c[1]); p.x = c[0] + r[0]; p.y = c[1] + r[1]; p.a = Math.atan2(Math.sin(p.a + by), Math.cos(p.a + by)); } this.check();
  }
  other() { const s = this.selected(), kind = this.gear(); if (kind === 'magnet') this.face((Math.round(s.a / (Math.PI / 2)) + 5) % 4); else if (kind) this.set(x => { x.dir = -x.dir; }); else this.flip(); } // the other way round, whatever that means for it
  hold() { if (this.sel?.t === 'part') this.set(s => { if (s.hold) delete s.hold; else s.hold = 1; }); }
  copy() { const p = this.selected(); if (this.sel?.t !== 'part' || !this.room(M.kindOf(p))) return; this.#add(p); }
  #add(p) { if (M.MATS[p.m]?.road && !this.level.road) p = { ...p, m: 'steel' }; const n = { ...M.clone(p), id: this.d.next++, x: p.x + 0.2, y: p.y + 0.2 }; delete n.hold; this.d.parts.push(n); this.commit(); this.select('part', n.id); }
  reshaped() { const n = M.dropLoose(this.d); if (n) this.on.toast(n > 1 ? `${n} joints fell off that part.` : 'A joint fell off that part.'); } // joints that are no longer on the part they were in
  // Turns a magnet so that it pulls to one side (0 down, 1 right, 2 up, 3 left). One pin or weld may hold it already: then it turns around that.
  face(n) {
    const p = this.selected(); if (this.sel?.t !== 'part' || !M.isMagnet(p)) return; const on = this.d.joints.flatMap(j => j.at.filter(e => e.p === p.id)), a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][n];
    if (on.length > 1 || this.d.cyls.some(c => c.a.p === p.id || c.b.p === p.id)) { this.on.toast('It is attached in more than one place. Remove all but one, then turn it.'); return; }
    if (on[0]) { const q = M.toWorld(p, [on[0].x, on[0].y]), r = M.rot(a, on[0].x, on[0].y); p.x = q[0] - r[0]; p.y = q[1] - r[1]; } p.a = a; this.commit();
  }
  flip() { const p = this.selected(); if (this.sel?.t !== 'part' || p.k !== 'p' || M.isMagnet(p)) return; if (this.linked(p.id)) { this.on.toast('Unpin this plate first, then flip it.'); return; } p.pts = p.pts.map(([x, y]) => [-x, y]).reverse(); p.a = -p.a; this.commit(); }

  // ---------- drawn on top of the machine ----------
  stroke(g, px, a, b, max) { // how far the rod end gets when the cylinder is fully out
    const L = M.dist(a, b); if (L < 0.05 || max - L < 0.02) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = [a[0] + u[0] * max, a[1] + u[1] * max], n = [-u[1] * 11 * px, u[0] * 11 * px];
    g.strokeStyle = C.zone; g.lineWidth = 2.4 * px; g.setLineDash([7 * px, 6 * px]); g.beginPath(); g.moveTo(...b); g.lineTo(...e); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(e[0] + n[0], e[1] + n[1]); g.lineTo(e[0] - n[0], e[1] - n[1]); g.stroke(); label(g, e[0], e[1] + Math.abs(n[1]) + 10 * px, 'fully out', 12 * px, '#1F4F86');
  }
  overlay(g, px) {
    const a = this.act;
    if (a?.k === 'rect' && a.moved) { const x = Math.min(a.a[0], a.b[0]), y = Math.min(a.a[1], a.b[1]), w = Math.abs(a.a[0] - a.b[0]), h = Math.abs(a.a[1] - a.b[1]); g.fillStyle = 'rgba(42,109,181,.2)'; g.fillRect(x, y, w, h); g.lineWidth = 2.4 * px; g.strokeStyle = C.zone; g.strokeRect(x, y, w, h); label(g, x + w / 2, y + h + 14 * px, `${w.toFixed(2)} × ${h.toFixed(2)} m`, 13 * px, C.ink); }
    if (a?.k === 'wheel') { g.beginPath(); g.arc(a.c[0], a.c[1], a.r, 0, 7); g.fillStyle = 'rgba(42,109,181,.2)'; g.fill(); g.lineWidth = 2.4 * px; g.strokeStyle = C.zone; g.stroke(); label(g, a.c[0], a.c[1] + a.r + 14 * px, `${a.r.toFixed(2)} m`, 13 * px, C.ink); }
    if (a?.k === 'magnet') { magnet(g, { pts: M.magnetPts(a.s), l: this.layer }, { x: a.c[0], y: a.c[1], a: 0 }, { ghost: true }); label(g, a.c[0], a.c[1] + a.s / 4 + 14 * px, `${a.s.toFixed(2)} m`, 13 * px, C.ink); }
    if (a?.k === 'cyl' && a.moved) { const e = this.grip(a.b, a.s.id)?.q || a.b, D = M.dist(a.s.q, e); this.stroke(g, px, a.s.q, e, Math.min(D, M.maxLen(this.level)) * (1 + M.STROKE)); cylinder(g, a.s.q, e, Math.max(0.15, Math.min(D, M.maxLen(this.level))), { ghost: true }); label(g, a.b[0], a.b[1] + 24 * px, `${D.toFixed(2)} m`, 13 * px, C.ink); }
    if (this.sel?.t === 'cyl' && this.selected()) { const c = this.selected(); this.stroke(g, px, M.endPos(this.d, c.a), M.endPos(this.d, c.b), M.reach(c)); }
    const t = this.turner(); if (t) { g.beginPath(); g.moveTo(...t.base); g.lineTo(...t.q); g.lineWidth = 2 * px; g.strokeStyle = C.zone; g.stroke(); }
    for (const h of this.handles()) if (h.k !== 'joint') h.k === 'mid' ? diamond(g, px, h.q) : dot(g, px, h.q, a?.i === h.i && a?.k === 'corner' ? 11 : 8);
    if (a?.k === 'corner') { const p = this.selected(), q = M.toWorld(p, p.pts[a.i]); label(g, q[0], q[1] + 24 * px, a.tangled ? 'edges cross' : a.flat ? 'let go to remove' : `${q[0].toFixed(2)}, ${q[1].toFixed(2)}`, 13 * px, a.tangled ? '#A83B1E' : C.ink); }
  }
}

// The level editor: tools, gestures, selection, undo. Works on the plain data described in custom.js.
import * as M from './model.js'; import * as L from './custom.js'; import { floor } from './levels/parts.js'; import { C, dot, label } from './render.js'; import { esc, segs, slide, head, row } from './ui.js'; import { cargoShapes } from './shapes.js';
const SNAP = 0.05, snap = v => Math.round(v / SNAP) * SNAP, snapQ = q => q.map(snap), r3 = v => Math.round(v * 1000) / 1000, DEG = Math.PI / 180;
const BOXY = ['crate', 'box', 'block', 'lift', 'press', 'spin', 'gate', 'button'];
const m2 = v => `${(+v).toFixed(2)} m`, SHOW = { w: ['Width', m2, 0.05], h: ['Height', m2, 0.05], r: ['Radius', m2, 0.01], m: ['Weight', v => `${v} kg`, 1], p: ['Every', v => `${v} s`, 0.5], v: ['Speed', v => v, 0.1], a: ['Angle', v => `${v}°`, 5] };
export class Maker {
  tools = [['pick', 'Move', 'pose'], ['ground', 'Ground', 'ground'], ['block', 'Block', 'block'], ['cargo', 'Cargo', 'cargo'], ['loose', 'Loose', 'loose'], ['moving', 'Moving', 'moving'], ['bolt', 'Bolt', 'bolt']];
  constructor(view, on) { this.view = view; this.on = on; this.tool = 'pick'; this.sel = null; this.undoStack = []; this.redoStack = []; this.act = null; this.last4 = { cargo: 'crate', loose: 'rock', moving: 'lift' }; }
  hint(t) { return { pick: 'Drag anything to move it. Tap it for its settings.', ground: 'Tap the ground line to add a point, then drag it.', block: 'Drag out a block. It can be slick or a moving belt.', cargo: 'Tap where the cargo should start. It drops onto what is below.', loose: 'Tap to add rocks, boxes and drums that can be pushed around.', moving: 'Tap to add a lift, press, spinner, gate or button.', bolt: 'Tap to add a blue bolt that machines can be pinned to.' }[t]; }
  load(d) { this.d = d; this.last = JSON.stringify(d); this.undoStack = []; this.redoStack = []; this.sel = null; this.act = null; this.tool = 'pick'; }
  level() { const now = JSON.stringify(this.d); if (now !== this.was) { this.was = now; this.made = L.compile(this.d); } return this.made; }
  px(n) { return n / this.view.z; }

  // ---------- history ----------
  commit() { const now = JSON.stringify(this.d, (k, v) => typeof v === 'number' ? r3(v) : v); this.d = JSON.parse(now); if (now === this.last) return; this.undoStack.push(this.last); if (this.undoStack.length > 120) this.undoStack.shift(); this.redoStack = []; this.last = now; this.on.change(); }
  #swap(from, to) { if (!from.length) return; to.push(this.last); this.last = from.pop(); this.d = JSON.parse(this.last); if (this.sel && this.sel.t !== 'level' && !this.selected()) this.sel = null; this.on.change(); }
  undo() { this.#swap(this.undoStack, this.redoStack); } redo() { this.#swap(this.redoStack, this.undoStack); }
  cancel() { if (this.act) { this.d = JSON.parse(this.last); this.act = null; } }

  // ---------- lookups ----------  sel: { t: 'item' | 'point' | 'goal' | 'zone' | 'level', i }
  selected() { const s = this.sel; return !s ? null : s.t === 'item' ? this.d.items[s.i] : s.t === 'point' ? this.d.line[s.i] : s.t === 'goal' ? this.d.goals[s.i] : s.t === 'zone' ? this.d.zone : this.d; }
  select(t, i) { this.sel = t ? { t, i } : null; this.on.select(); }
  has(o, q, pad = 0) { if (o.k === 'egg' || o.k === 'bottle') { const [w, h] = o.k === 'egg' ? [0.36, 0.46] : [0.3, 0.9]; return Math.abs(q[0] - o.x) < w / 2 + pad && Math.abs(q[1] - o.y) < h / 2 + pad; } if (o.r || o.k === 'bolt') return Math.hypot(q[0] - o.x, q[1] - o.y) < (o.r || 0.1) + pad; const l = M.rot(-(o.a || 0) * DEG, q[0] - o.x, q[1] - o.y); return Math.abs(l[0]) < o.w / 2 + pad && Math.abs(l[1]) < o.h / 2 + pad; }
  under(q) { // everything at this spot, from small and near to large
    const pad = this.px(9), out = []; this.d.line.forEach((p, i) => { if (M.dist(p, q) < this.px(16)) out.push(['point', i]); }); for (let i = this.d.items.length - 1; i >= 0; i--) if (this.has(this.d.items[i], q, pad)) out.push(['item', i]);
    const inR = r => q[0] > r[0] - pad && q[0] < r[0] + r[2] + pad && q[1] > r[1] - pad && q[1] < r[1] + r[3] + pad; this.d.goals.forEach((g, i) => { if (inR(g)) out.push(['goal', i]); }); if (this.d.zone && inR(this.d.zone)) out.push(['zone', 0]); return out;
  }
  edge() { const s = this.selected(), t = this.sel?.t; return !s || t === 'level' || t === 'zone' ? null : t === 'item' ? [s.x + Math.max(s.dx || 0, 0) + (s.r || (s.w || 0.3) / 2), s.y] : t === 'goal' ? [s[0] + s[2], s[1]] : s; } // the right end of what is selected
  // Corner handles, a radius handle, and for things that travel the far end of the trip.
  handles() {
    const s = this.selected(), t = this.sel?.t; if (!s || t === 'level') return []; if (t === 'point') return []; if (t !== 'item') return [0, 1, 2, 3].map(i => ({ k: 'rect', i, q: [s[0] + (i % 3 ? s[2] : 0), s[1] + (i > 1 ? s[3] : 0)] }));
    const out = []; if (s.r) out.push({ k: 'radius', q: [s.x + s.r * Math.SQRT1_2, s.y + s.r * Math.SQRT1_2] }); else if (BOXY.includes(s.k) && !s.a) for (let i = 0; i < 4; i++) out.push({ k: 'size', i, q: [s.x + (i % 3 ? 0.5 : -0.5) * s.w, s.y + (i > 1 ? 0.5 : -0.5) * s.h] }); if ('dx' in s) out.push({ k: 'trip', q: [s.x + s.dx, s.y + s.dy] }); return out;
  }

  // ---------- gestures ----------
  down(q) {
    const h = this.handles().map(h => [h, M.dist(h.q, q)]).filter(a => a[1] < this.px(22)).sort((a, b) => a[1] - b[1])[0]?.[0], o = h && this.selected(), base = { from: q, was: JSON.stringify(this.selected()) };
    if (h) { this.act = { ...h, ...base, fix: h.k === 'rect' ? [o[0] + (h.i % 3 ? 0 : o[2]), o[1] + (h.i > 1 ? 0 : o[3])] : h.k === 'size' ? [o.x + (h.i % 3 ? -0.5 : 0.5) * o.w, o.y + (h.i > 1 ? -0.5 : 0.5) * o.h] : null }; return; }
    if (this.tool === 'ground') { let i = this.d.line.findIndex(p => M.dist(p, q) < this.px(20)); if (i < 0) { if (this.d.line.length >= L.MOST.points) { this.on.toast(`${L.MOST.points} points is the most.`); this.act = { k: 'pan', from: q }; return; } i = this.insert(q); this.act = { k: 'point', i, from: q, fresh: true }; } else this.act = { k: 'point', i, from: q, off: [this.d.line[i][0] - q[0], this.d.line[i][1] - q[1]] }; this.sel = { t: 'point', i }; return; }
    if (this.tool === 'block') { this.act = { k: 'draw', from: q, a: snapQ(q), b: snapQ(q) }; return; }
    if (this.tool !== 'pick') { this.act = { k: 'tap', from: q }; return; }
    const all = this.under(q), hit = all.find(([t, i]) => this.sel?.t === t && this.sel.i === i) || all[0]; if (!hit || (hit[0] === 'zone' && this.sel?.t !== 'zone')) { this.act = { k: 'pan', from: q }; return; } // the big blue zone only moves once it is selected
    const [t, i] = hit, s = t === 'item' ? this.d.items[i] : null, p = t === 'item' ? [s.x, s.y] : t === 'point' ? this.d.line[i] : t === 'goal' ? this.d.goals[i] : this.d.zone; this.act = t === 'point' ? { k: 'point', i, from: q, off: [p[0] - q[0], p[1] - q[1]] } : { k: 'drag', t, i, from: q, off: [p[0] - q[0], p[1] - q[1]] };
  }
  insert(q) { // a new ground point on the stretch nearest to the finger
    const l = this.d.line; let best = 0, near = 1e9; for (let i = 0; i + 1 < l.length; i++) { const d = M.segDist(q, l[i], l[i + 1]); if (d < near) { near = d; best = i; } } if (q[0] < l[0][0] && M.dist(q, l[0]) < near + 0.01) { l.unshift(snapQ(q)); return 0; } if (q[0] > l.at(-1)[0] && M.dist(q, l.at(-1)) < near + 0.01) { l.push(snapQ(q)); return l.length - 1; } l.splice(best + 1, 0, snapQ(q)); return best + 1;
  }
  move(q) {
    const a = this.act; if (!a) return; if (!a.moved && M.dist(a.from, q) < this.px(5)) return; a.moved = true; const s = this.selected(), F = this.sel?.t === 'item' && L.FIELDS[s.k], lim = (f, v) => Math.max(F[f][0], Math.min(F[f][1], v));
    if (a.k === 'pan') { this.view.x -= q[0] - a.from[0]; this.view.y -= q[1] - a.from[1]; }
    if (a.k === 'draw') a.b = snapQ(q);
    if (a.k === 'point') { this.d.line[a.i] = snapQ([q[0] + (a.off?.[0] || 0), q[1] + (a.off?.[1] || 0)]); a.bad = M.tangled(floor(this.d.line).pts); }
    if (a.k === 'drag') { const p = snapQ([q[0] + a.off[0], q[1] + a.off[1]]); if (a.t === 'item') Object.assign(this.d.items[a.i], { x: p[0], y: p[1] }); else (a.t === 'goal' ? this.d.goals[a.i] : this.d.zone).splice(0, 2, ...p); }
    if (a.k === 'rect') { const [x, y] = snapQ(q), [u, v] = a.fix, w = Math.max(0.2, Math.abs(x - u)), h = Math.max(0.2, Math.abs(y - v)); s.splice(0, 4, x < u ? u - w : u, y < v ? v - h : v, w, h); }
    if (a.k === 'size') { const [x, y] = snapQ(q), [u, v] = a.fix, w = lim('w', Math.abs(x - u)), h = lim('h', Math.abs(y - v)); Object.assign(s, { w, h, x: u + (x < u ? -w : w) / 2, y: v + (y < v ? -h : h) / 2 }); }
    if (a.k === 'radius') s.r = lim('r', snap(M.dist([s.x, s.y], q)));
    if (a.k === 'trip') { s.dx = lim('dx', snap(q[0] - s.x)); s.dy = lim('dy', snap(q[1] - s.y)); }
  }
  up(q) {
    const a = this.act; this.act = null; if (!a) return; const tapped = !a.moved;
    if (a.k === 'point') { if (a.bad) { this.d = JSON.parse(this.last); if (a.fresh) this.sel = null; this.on.toast('The ground cannot cross itself.'); } this.commit(); if (tapped || a.fresh) this.select('point', a.i); return; }
    if (a.k === 'draw') { const x0 = Math.min(a.a[0], a.b[0]), y0 = Math.min(a.a[1], a.b[1]), w = Math.abs(a.a[0] - a.b[0]), h = Math.abs(a.a[1] - a.b[1]); if (tapped || w < 0.09 || h < 0.04) { const i = this.d.items.findLastIndex(o => o.k === 'block' && this.has(o, q, this.px(9))); this.select(i >= 0 && 'item', i); return; } this.add({ ...L.fresh('block', x0 + w / 2, y0 + h / 2), w, h: Math.max(0.1, h) }); return; }
    if (a.k === 'tap') { const k = this.tool === 'bolt' ? 'bolt' : this.last4[this.tool], i = this.d.items.findLastIndex(o => L.family(o.k) === L.family(k) && this.has(o, q, this.px(6))); if (i >= 0) { this.select('item', i); return; } const o = L.fresh(k, ...snapQ(q)); if (!['bolt', 'lift', 'press', 'spin', 'gate'].includes(k)) this.drop(o); this.add(o); return; }
    if (tapped && (a.k === 'pan' || a.k === 'drag')) { const all = this.under(q), i = all.findIndex(([t, n]) => this.sel?.t === t && this.sel.i === n), n = all[(i + 1) % all.length]; this.select(n?.[0], n?.[1]); return; }
    if (a.k !== 'pan') { this.commit(); if (a.k === 'drag') this.select(a.t, a.i); else this.on.select(); }
  }
  add(o) { if (this.d.items.length >= L.MOST.items) { this.on.toast(`${L.MOST.items} things is the most a level can have.`); return; } if (o.dy > 0) { const top = this.view.toWorld(0, 84)[1]; if (o.y + o.dy > top) o.dy = Math.max(0.3, snap(top - o.y)); } this.d.items.push(o); this.commit(); this.select('item', this.d.items.length - 1); }
  drop(o) { // lets a new thing fall onto whatever is below the finger
    const lv = L.compile({ ...this.d, items: [...this.d.items] }), only = L.compile({ ...this.d, items: [o] }), c = only.cargo[0] || only.props[0], shapes = o.k === 'button' ? [{ pts: [[-o.w / 2, -o.h / 2], [o.w / 2, -o.h / 2], [o.w / 2, o.h / 2], [-o.w / 2, o.h / 2]] }] : c.k === 'stone' || c.k === 'ball' ? [{ r: o.r }] : c.k === 'box' ? [{ pts: [[-o.w / 2, -o.h / 2], [o.w / 2, -o.h / 2], [o.w / 2, o.h / 2], [-o.w / 2, o.h / 2]] }] : cargoShapes(c).filter(s => !s.light);
    const hits = y => M.intoLevel({ parts: shapes.map((s, i) => s.r ? { id: i + 1, k: 'w', r: s.r, x: o.x, y, a: 0 } : { id: i + 1, k: 'p', pts: s.pts, x: o.x, y, a: 0 }) }, lv).length > 0; let y = o.y, n = 0; while (hits(y) && n++ < 60) y += 0.1; if (hits(y)) return; n = 0; while (!hits(y - 0.05) && n++ < 400) y -= 0.05; if (n >= 400) return; while (!hits(y - 0.01)) y -= 0.01; o.y = r3(y + 0.02); // intoLevel allows 3 cm of overlap
  }

  // ---------- settings ----------
  panel() {
    const s = this.selected(), t = this.sel?.t; if (!s) return ''; const sl = (f, name, show, step, [lo, hi]) => slide(f, name, s[f] || 0, lo, hi, step, show);
    if (t === 'level') return head('Level') + `<div class="cap">Name</div><input type="text" data-text="n" maxlength="40" value="${esc(s.n)}" aria-label="Name"><div class="cap">What to do</div><input type="text" data-text="j" maxlength="140" value="${esc(s.j)}" placeholder="Say what the job is" aria-label="What to do">`
      + slide('limit', 'Time limit', s.limit, 0, 120, 1, v => +v ? `${v} s` : 'None') + slide('max', 'Most parts', s.max, 0, 40, 1, v => +v ? v : 'Any') + '<div class="cap">Cargo counts when</div>' + segs('fit', [[0, 'Middle is in'], [1, 'All is in']], s.fit, 'Cargo counts when') + '<div class="cap">And stays for</div>' + segs('hold', [[0.5, '0.5 s'], [1, '1 s'], [2, '2 s'], [3, '3 s']], s.hold, 'And stays for') + '<div class="cap">Gravity</div>' + segs('g', [['earth', 'Earth'], ['mars', 'Mars'], ['moon', 'Moon']], s.g, 'Gravity') + '<div class="cap">Machines start</div>' + segs('open', [[0, 'In blue zone'], [1, 'Anywhere']], s.zone ? 0 : 1, 'Machines start') + row(['goal', 'Add a delivery zone']);
    if (t === 'point') return head('Ground point', `${s[0].toFixed(2)}, ${s[1].toFixed(2)}`) + (this.d.line.length > 2 ? row(['del', 'Delete', 'del']) : '<p>The ground needs two points.</p>');
    if (t === 'goal') return head('Delivery zone', `${s[2].toFixed(1)} × ${s[3].toFixed(1)} m`) + '<p>Drag a corner to resize it.</p>' + row(['del', 'Delete', 'del']);
    if (t === 'zone') return head('Build zone', `${s[2].toFixed(1)} × ${s[3].toFixed(1)} m`) + '<p>Machines have to start inside. Drag a corner to resize it.</p>' + row(['anywhere', 'Allow building anywhere']);
    const fam = L.family(s.k), F = L.FIELDS[s.k], names = { ...SHOW }; if (s.k === 'spin') { names.w = ['Length', m2, 0.05]; names.h = ['Thickness', m2, 0.05]; names.v = ['Speed', v => `${Math.round(v / 6)} rpm`, 6]; } if (s.k === 'block') names.v = ['Belt speed', v => `${(+v).toFixed(1)} m/s`, 0.1];
    let h = head(L.KINDS[s.k]) + (fam.length > 1 ? `<div class="kinds">${fam.map(k => `<button data-set="k" data-v="${k}" class="${k === s.k ? 'on' : ''}" aria-pressed="${k === s.k}">${L.KINDS[k]}</button>`).join('')}</div>` : '') + (s.k === 'block' ? segs('s', [['plain', 'Plain'], ['ice', 'Slick'], ['belt', 'Belt']], s.s, 'Surface') : '');
    for (const f of ['r', 'w', 'h', 'm', 'p', 'v']) if (F[f] && !(f === 'v' && s.k === 'block' && s.s !== 'belt')) h += sl(f, names[f][0], names[f][1], names[f][2], F[f]); if (s.k === 'block' || s.k === 'box') h += sl('a', ...['Angle', v => `${v}°`, 5], [-90, 90]);
    const flag = (f, a, b, name) => segs(f, [[0, a], [1, b]], s[f] ? 1 : 0, name); if (s.k === 'crate' || s.k === 'ball') h += flag('soft', 'Sturdy', 'Fragile', 'Strength'); if (s.k === 'crate') h += flag('up', 'May tip', 'Keep upright', 'Tipping') + flag('knob', 'Plain', 'With a hook', 'Top'); if (s.k === 'button') h += flag('stay', 'While pressed', 'Stays on', 'Button') + '<p>Opens every gate. With several buttons, all of them have to be down.</p>'; if ('dx' in s) h += '<p>Drag the dot to where it should go.</p>'; if (s.k === 'egg' || s.k === 'bottle') h += '<p>Breaks when it lands hard.</p>';
    return h + row(['copy', 'Copy'], ['del', 'Delete', 'del']);
  }
  press(b) {
    const s = this.selected(); if (!s) return; if (b.do === 'del') { this.remove(); return; } if (b.do === 'copy') { this.add({ ...s, x: s.x + 0.3, y: s.y + 0.3 }); return; }
    if (b.do === 'anywhere') { this.d.zone = null; this.sel = null; this.commit(); return; } if (b.do === 'goal') { if (this.d.goals.length >= L.MOST.goals) { this.on.toast(`${L.MOST.goals} delivery zones is the most.`); return; } this.d.goals.push([snap(this.view.x), snap(this.view.y), 2, 1.3]); this.commit(); this.select('goal', this.d.goals.length - 1); return; }
    const f = b.set; if (!f) return; if (f === 'open') { this.d.zone = +b.v ? null : [0, 0, 3.8, 2.2]; this.commit(); return; } if (f === 'k') { const o = L.fresh(b.v, s.x, s.y); for (const k of ['w', 'h', 'r', 'm', 'dx', 'dy']) if (k in o && k in s && !(b.v === 'spin' || s.k === 'spin')) o[k] = s[k]; for (const t of ['cargo', 'loose', 'moving']) if (L.family(b.v) === L.family(this.last4[t])) this.last4[t] = b.v; if (!('dx' in o) || !('dx' in s)) for (const k of ['w', 'h']) if (k in o) o[k] = L.fresh(b.v, 0, 0)[k]; this.d.items[this.sel.i] = o; this.commit(); return; }
    s[f] = ['g', 's'].includes(f) ? b.v : +b.v; this.commit();
  }
  slide(el, done) {
    const s = this.selected(); if (!s) return; if (el.dataset.text) { s[el.dataset.text] = el.value; if (done) { this.typing = true; this.commit(); this.typing = false; } return; } const f = el.dataset.num; if (!f) return; const v = +el.value, F = SHOW[f]; s[f] = v;
    const b = el.parentNode.querySelector('b'); if (b) b.textContent = f === 'limit' ? (v ? `${v} s` : 'None') : f === 'max' ? (v || 'Any') : f === 'v' ? (s.k === 'spin' ? `${Math.round(v / 6)} rpm` : `${v.toFixed(1)} m/s`) : F[1](v); if (done) this.commit();
  }
  remove() { const s = this.sel; if (!s || s.t === 'level') return; if (s.t === 'item') this.d.items.splice(s.i, 1); else if (s.t === 'goal') this.d.goals.splice(s.i, 1); else if (s.t === 'point') { if (this.d.line.length <= 2) return; const keep = this.d.line.splice(s.i, 1); if (M.tangled(floor(this.d.line).pts)) { this.d.line.splice(s.i, 0, ...keep); this.on.toast('The ground would cross itself without this point.'); return; } } else this.d.zone = null; this.select(null); this.commit(); }

  // ---------- drawn on top ----------
  overlay(g, px) {
    const s = this.selected(), t = this.sel?.t, a = this.act, box = (o, c = C.zone) => { g.save(); g.translate(o.x, o.y); g.rotate((o.a || 0) * DEG); const [w, h] = o.k === 'egg' ? [0.36, 0.46] : o.k === 'bottle' ? [0.3, 0.9] : [o.w, o.h]; g.beginPath(); if (o.r || o.k === 'bolt') g.arc(0, 0, (o.r || 0.1) + 3 * px, 0, 7); else g.rect(-w / 2 - 3 * px, -h / 2 - 3 * px, w + 6 * px, h + 6 * px); g.lineWidth = 3 * px; g.strokeStyle = c; g.stroke(); g.restore(); };
    if (this.tool === 'ground' || t === 'point') this.d.line.forEach((q, i) => dot(g, px, q, t === 'point' && this.sel.i === i ? 10 : 7, t === 'point' && this.sel.i === i ? C.zone : C.ui, t === 'point' && this.sel.i === i ? C.ui : C.zone));
    if (t === 'item' && s) { if ('dx' in s) { g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + s.dx, s.y + s.dy); g.setLineDash([7 * px, 6 * px]); g.lineWidth = 2.4 * px; g.strokeStyle = C.zone; g.stroke(); g.setLineDash([]); } box(s); } if ((t === 'goal' || t === 'zone') && s) { g.beginPath(); g.rect(...s); g.lineWidth = 3 * px; g.strokeStyle = C.zone; g.stroke(); }
    if (a?.k === 'draw' && a.moved) { const x = Math.min(a.a[0], a.b[0]), y = Math.min(a.a[1], a.b[1]), w = Math.abs(a.a[0] - a.b[0]), h = Math.abs(a.a[1] - a.b[1]); g.fillStyle = 'rgba(42,109,181,.2)'; g.fillRect(x, y, w, h); g.lineWidth = 2.4 * px; g.strokeStyle = C.zone; g.strokeRect(x, y, w, h); label(g, x + w / 2, y + h + 14 * px, `${w.toFixed(2)} × ${h.toFixed(2)} m`, 13 * px, C.ink); }
    if (a?.k === 'point' && a.moved) { const q = this.d.line[a.i]; label(g, q[0], q[1] + 24 * px, a.bad ? 'lines cross' : `${q[0].toFixed(2)}, ${q[1].toFixed(2)}`, 13 * px, a.bad ? '#A83B1E' : C.ink); } for (const h of this.handles()) dot(g, px, h.q, h.k === 'trip' ? 10 : 8);
  }
}

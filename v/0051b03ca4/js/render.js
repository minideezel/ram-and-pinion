// Draws the level and the machine on a canvas. World units are metres with y up; the camera does the flipping.
import { endPos, jointPos, dist, LEVERS, toWorld, isMagnet, magnetSize, ccw } from './model.js';
import { KNOB, cargoShapes, propShapes } from './shapes.js';
export const C = {
  bg: '#EAF2E3', minor: '#DCE9D4', major: '#C3D8BC', ink: '#16302B', ground: '#B4CBAF', edge: '#2F5D50', hatch: '#8FB08B',
  steel: '#7C9DB3', wood: '#DDA64F', rubber: '#3A4046', rubberPlate: '#6A727B', hub: '#C9D3D6', barrel: '#F3BA2F', rod: '#EEF2F3', arrow: '#C8EC4A',
  alu: '#C3CFD3', move: '#8F80C4', moveEdge: '#4C3F80', ice: '#A9D8E6', stone: '#A3AAA0', brick: '#B9866A',
  yoke: '#4B5C66', copper: '#C9824A',
  cargo: '#E4512F', cargoLight: '#F6A58F', zone: '#2A6DB5', ui: '#FBFDF8', bad: '#E4512F',
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`; };
const memo = new Map(), mx = (a, b, t) => { const k = a + b + t; if (!memo.has(k)) memo.set(k, mix(a, b, t)); return memo.get(k); };
const tint = (c, l) => l === 0 ? mix(c, '#0E2420', 0.24) : l === 2 ? mix(c, '#FFFFFF', 0.2) : c;
const FILL = Object.fromEntries(['steel', 'wood', 'rubber', 'alu'].map(m => [m, [0, 1, 2].map(l => { const base = m === 'rubber' ? C.rubberPlate : C[m], c = tint(base, l); return [c, l === 1 ? mix(c, C.ink, 0.55) : mix(base, C.ink, l ? 0.45 : 0.68)]; })]));

export class View {
  constructor(canvas) { this.el = canvas; this.g = canvas.getContext('2d'); this.x = 0; this.y = 0; this.z = 100; this.w = this.h = 1; }
  resize() { const r = this.el.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); this.w = r.width; this.h = r.height; this.dpr = d; this.el.width = Math.round(r.width * d); this.el.height = Math.round(r.height * d); }
  toWorld(px, py) { return [this.x + (px - this.w / 2) / this.z, this.y - (py - this.h / 2) / this.z]; }
  toScreen([x, y]) { return [(x - this.x) * this.z + this.w / 2, this.h / 2 - (y - this.y) * this.z]; }
  fit([x0, y0, x1, y1], pad = { l: 0, t: 0, r: 0, b: 0 }) { const w = this.w - pad.l - pad.r, h = this.h - pad.t - pad.b; this.z = Math.min(w / (x1 - x0), h / (y1 - y0)); this.x = (x0 + x1) / 2 + (pad.r - pad.l) / 2 / this.z; this.y = (y0 + y1) / 2 - (pad.b - pad.t) / 2 / this.z; }
  zoomAt(px, py, k) { const a = this.toWorld(px, py); this.z = Math.max(18, Math.min(520, this.z * k)); const b = this.toWorld(px, py); this.x += a[0] - b[0]; this.y += a[1] - b[1]; }
}

let hatch, grain;
function patterns(g) {
  const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / 200)); return p; };
  hatch = make(24, 24, q => { q.strokeStyle = C.hatch; q.lineWidth = 3.4; q.beginPath(); for (const o of [-24, 0, 24]) { q.moveTo(o - 2, 26); q.lineTo(o + 26, -2); } q.stroke(); });
  grain = make(64, 18, q => { q.strokeStyle = 'rgba(122,77,18,.24)'; q.lineWidth = 2.2; q.beginPath(); q.moveTo(0, 5); q.lineTo(38, 5); q.moveTo(22, 14); q.lineTo(64, 14); q.stroke(); });
}
function outline(g, pts, r = 0) {
  const n = pts.length; g.beginPath();
  if (!r) { pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); return; }
  for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = dist(p, a) || 1, lb = dist(p, b) || 1, q = Math.min(r, la / 2, lb / 2), s = [p[0] + (a[0] - p[0]) / la * q, p[1] + (a[1] - p[1]) / la * q], e = [p[0] + (b[0] - p[0]) / lb * q, p[1] + (b[1] - p[1]) / lb * q]; i ? g.lineTo(...s) : g.moveTo(...s); g.quadraticCurveTo(p[0], p[1], e[0], e[1]); }
  g.closePath();
}
const ring = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
const at = (g, p, f) => { g.save(); g.translate(p.x, p.y); g.rotate(p.a); f(); g.restore(); };
const lock = (g, px, x, y) => { const u = px; g.beginPath(); g.arc(x, y + 3 * u, 5 * u, 0, Math.PI); g.lineWidth = 2.6 * u; g.strokeStyle = C.ink; g.stroke(); g.beginPath(); g.roundRect(x - 8 * u, y - 9 * u, 16 * u, 12 * u, 2.5 * u); g.fillStyle = C.ink; g.fill(); g.lineWidth = 1.5 * u; g.strokeStyle = C.ui; g.stroke(); }; // held still while building
export function label(g, x, y, s, size, color, weight = 600, align = 'center') { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `${weight} ${size * 100}px Barlow, system-ui, sans-serif`; g.scale(0.01, 0.01); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, 0, size * 35); g.restore(); }
const tag = (g, x, y, s) => { ring(g, x, y, 0.078); g.fillStyle = C.ui; g.fill(); g.lineWidth = 0.014; g.strokeStyle = C.ink; g.stroke(); label(g, x, y, s, 0.115, C.ink); };

function plate(g, p, pose, { bad, ghost } = {}) {
  const [c, s] = FILL[p.m][p.l];
  if (!ghost) { g.save(); g.translate(0, -(0.02 + p.l * 0.016)); at(g, pose, () => { outline(g, p.pts, 0.05); g.fillStyle = 'rgba(14,34,30,.16)'; g.fill(); }); g.restore(); }
  at(g, pose, () => { outline(g, p.pts, 0.05); g.fillStyle = c; g.fill(); if (p.m === 'wood') { g.fillStyle = grain; g.fill(); } g.lineWidth = 0.016; g.strokeStyle = s; g.stroke(); if (bad) { g.fillStyle = 'rgba(228,81,47,.38)'; g.fill(); g.lineWidth = 0.028; g.strokeStyle = C.bad; g.stroke(); } });
}
// The bright strip is the face that pulls. on: null while building, otherwise whether the current is on.
export function magnet(g, p, pose, { bad, ghost, on = null, t = 0 } = {}) {
  const s = magnetSize(p), h = s / 4, body = tint(C.yoke, p.l), line = mx(C.yoke, C.ink, 0.6), f = Math.min(0.05, s * 0.11); if (ghost) g.globalAlpha = 0.6;
  if (!ghost) { g.save(); g.translate(0, -(0.02 + p.l * 0.016)); at(g, pose, () => { outline(g, p.pts, 0.04); g.fillStyle = 'rgba(14,34,30,.16)'; g.fill(); }); g.restore(); }
  at(g, pose, () => {
    if (on !== false) for (const [i, r] of [0.26, 0.4, 0.54].entries()) { g.beginPath(); g.ellipse(0, -h, r * s, r * s * 0.62, 0, Math.PI, 0); g.globalAlpha = (ghost ? 0.6 : 1) * (on ? 0.85 - 0.45 * ((t * 1.6 + i / 3) % 1) : 0.3); g.lineWidth = 0.016; g.strokeStyle = on ? '#6F9A12' : C.zone; g.stroke(); } g.globalAlpha = ghost ? 0.6 : 1;
    outline(g, p.pts, s * 0.08); g.fillStyle = body; g.fill(); g.lineWidth = 0.016; g.strokeStyle = line; g.stroke();
    const w = s * 0.36, y0 = -h + f + s * 0.05, y1 = h - s * 0.08, n = 6; g.fillStyle = C.copper; g.beginPath(); g.roundRect(-w, y0, w * 2, y1 - y0, s * 0.03); g.fill(); g.beginPath(); for (let i = 1; i < n; i++) { const x = -w + w * 2 * i / n; g.moveTo(x, y0); g.lineTo(x, y1); } g.lineWidth = s * 0.02; g.strokeStyle = mx(C.copper, C.ink, 0.45); g.stroke();
    g.beginPath(); g.roundRect(-s / 2, -h, s, f, s * 0.02); g.fillStyle = on ? C.arrow : C.hub; g.fill(); g.lineWidth = 0.012; g.strokeStyle = line; g.stroke();
    if (bad) { outline(g, p.pts, s * 0.08); g.fillStyle = 'rgba(228,81,47,.38)'; g.fill(); g.lineWidth = 0.028; g.strokeStyle = C.bad; g.stroke(); }
  }); g.globalAlpha = 1;
}
function wheel(g, p, pose, { bad } = {}) {
  const r = p.r; ring(g, pose.x, pose.y - 0.025, r); g.fillStyle = 'rgba(14,34,30,.16)'; g.fill();
  at(g, pose, () => {
    ring(g, 0, 0, r); g.fillStyle = C.rubber; g.fill(); g.lineWidth = 0.014; g.strokeStyle = '#26352f'; g.stroke(); ring(g, 0, 0, r * 0.66); g.fillStyle = C.hub; g.fill();
    g.fillStyle = mx(C.hub, C.rubber, 0.55); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; ring(g, Math.cos(a) * r * 0.43, Math.sin(a) * r * 0.43, r * 0.11); g.fill(); }
    if (bad) { ring(g, 0, 0, r); g.fillStyle = 'rgba(228,81,47,.45)'; g.fill(); }
  });
}
function pin(g, [x, y], r = 0.043) { ring(g, x, y, r); g.fillStyle = C.hub; g.fill(); g.lineWidth = 0.016; g.strokeStyle = '#2a3034'; g.stroke(); ring(g, x, y, r * 0.3); g.fillStyle = '#2a3034'; g.fill(); }
function weld(g, [x, y]) { const s = 0.05; g.beginPath(); g.roundRect(x - s, y - s, s * 2, s * 2, 0.02); g.fillStyle = C.hub; g.fill(); g.lineWidth = 0.016; g.strokeStyle = '#2a3034'; g.stroke(); g.beginPath(); g.moveTo(x - 0.024, y - 0.024); g.lineTo(x + 0.024, y + 0.024); g.moveTo(x + 0.024, y - 0.024); g.lineTo(x - 0.024, y + 0.024); g.stroke(); }
function arc(g, [x, y], r, dir) { // the way a wheel with a catch can turn
  const a = Math.PI / 2 - dir * 0.8, b = Math.PI / 2 + dir * 0.8, e = [x + r * Math.cos(b), y + r * Math.sin(b)], t = b + dir * Math.PI / 2; g.beginPath(); g.arc(x, y, r, a, b, dir < 0); g.lineWidth = 0.05; g.strokeStyle = C.ink; g.stroke();
  g.beginPath(); g.moveTo(e[0] + 0.16 * Math.cos(t), e[1] + 0.16 * Math.sin(t)); for (const k of [1, -1]) g.lineTo(e[0] + 0.1 * Math.cos(b) * k, e[1] + 0.1 * Math.sin(b) * k); g.closePath(); g.fillStyle = C.ink; g.fill();
}
function motor(g, [x, y], r, dir, spin = 0) { // the arrow shows which way "forward" turns
  ring(g, x, y, r); g.fillStyle = C.ink; g.fill(); g.lineWidth = 0.014; g.strokeStyle = C.hub; g.stroke();
  g.save(); g.translate(x, y); g.scale(dir > 0 ? 1 : -1, 1); g.rotate(-spin); const q = r * 0.55; g.beginPath(); g.arc(0, 0, q, Math.PI * 0.85, -Math.PI * 0.45, true); g.lineWidth = r * 0.22; g.strokeStyle = C.arrow; g.stroke();
  const a = -Math.PI * 0.45, hx = Math.cos(a) * q, hy = Math.sin(a) * q, tx = Math.sin(a), ty = -Math.cos(a), nx = Math.cos(a), ny = Math.sin(a); g.beginPath(); g.moveTo(hx + tx * r * 0.5, hy + ty * r * 0.5); g.lineTo(hx + nx * r * 0.38, hy + ny * r * 0.38); g.lineTo(hx - nx * r * 0.38, hy - ny * r * 0.38); g.closePath(); g.fillStyle = C.arrow; g.fill(); g.restore();
}
export function cylinder(g, a, b, min, o = {}) {
  const L = dist(a, b), w = Math.max(0.075, Math.min(0.15, min * 0.2)), bl = Math.max(min - w * 0.75, w), ang = Math.atan2(b[1] - a[1], b[0] - a[0]); g.save(); g.translate(...a); g.rotate(ang); if (o.ghost) g.globalAlpha = 0.6;
  const box = (x0, x1, h, fill, s) => { g.beginPath(); g.roundRect(x0, -h, Math.max(0.01, x1 - x0), h * 2, 0.018); g.fillStyle = fill; g.fill(); g.lineWidth = 0.014; g.strokeStyle = s; g.stroke(); }, st = mx(C.barrel, C.ink, 0.6);
  if (o.sel) { g.beginPath(); g.roundRect(-0.1, -w * 0.85, L + 0.2, w * 1.7, 0.07); g.fillStyle = 'rgba(42,109,181,.18)'; g.fill(); g.lineWidth = 0.024; g.strokeStyle = C.zone; g.stroke(); }
  box(Math.min(bl - 0.04, L - 0.02), L, w * 0.23, C.rod, '#6b7478'); box(0.03, bl, w / 2, C.barrel, st); box(bl - 0.06, bl + 0.01, w * 0.58, mx(C.barrel, C.rubber, 0.35), st);
  g.beginPath(); g.moveTo(0.08, w * 0.2); g.lineTo(Math.max(0.1, bl - 0.1), w * 0.2); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.018; g.stroke(); g.restore();
  pin(g, a, 0.046); pin(g, b, 0.046); if (o.tag) tag(g, a[0] + Math.cos(ang) * bl * 0.5, a[1] + Math.sin(ang) * bl * 0.5, o.tag);
}
const rivet = (g, x, y, r = 0.022) => { ring(g, x, y, r); g.fillStyle = mx(C.steel, C.ink, 0.55); g.fill(); };
function crate(g, c, pose) {
  at(g, pose, () => {
    const w = c.w / 2, h = c.h / 2, d = mx(C.cargo, C.ink, 0.45), i = Math.min(0.06, h * 0.25);
    if (c.knob) { g.fillStyle = d; g.fillRect(-0.04, h, 0.08, KNOB[1] + 0.01); g.beginPath(); g.roundRect(-KNOB[0], h + KNOB[1], KNOB[0] * 2, KNOB[2] - KNOB[1], 0.02); g.fill(); g.fillRect(-KNOB[0], h + KNOB[3], 0.05, KNOB[1] - KNOB[3] + 0.02); g.fillRect(KNOB[0] - 0.05, h + KNOB[3], 0.05, KNOB[1] - KNOB[3] + 0.02); }
    g.beginPath(); g.roundRect(-w, -h, w * 2, h * 2, 0.03); g.fillStyle = C.cargo; g.fill(); g.lineWidth = 0.018; g.strokeStyle = d; g.stroke();
    if (c.metal) { const j = i * 0.8, r = Math.min(0.022, h * 0.09); g.beginPath(); g.rect(-w + j, -h + j, (w - j) * 2, (h - j) * 2); g.fillStyle = mx(C.steel, '#FFFFFF', 0.25); g.fill(); g.lineWidth = 0.014; g.strokeStyle = d; g.stroke(); g.save(); g.clip(); g.beginPath(); for (const x of [-0.45, 0.35]) { g.moveTo(w * x - h, -h); g.lineTo(w * x + h, h); } g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = Math.min(0.09, w * 0.25); g.stroke(); g.restore(); for (const a of [-1, 1]) for (const b of [-1, 1]) rivet(g, a * (w - j - r * 2), b * (h - j - r * 2), r); return; }
    g.beginPath(); g.moveTo(-w + i, -h + i); g.lineTo(w - i, h - i); g.moveTo(w - i, -h + i); g.lineTo(-w + i, h - i); g.strokeStyle = C.cargoLight; g.lineWidth = 0.04; g.stroke(); g.strokeStyle = d; g.lineWidth = 0.014; g.strokeRect(-w + i, -h + i, (w - i) * 2, (h - i) * 2);
  });
}
function ball(g, c, pose, fill = C.cargo, light = C.cargoLight) { if (c.metal && fill === C.cargo) { ball(g, { r: c.r }, pose, C.cargo); ball(g, { r: c.r * 0.8 }, pose, mx(C.steel, '#FFFFFF', 0.25), '#FFFFFF'); return; } at(g, pose, () => { ring(g, 0, 0, c.r); g.fillStyle = fill; g.fill(); g.lineWidth = 0.018; g.strokeStyle = mx(fill, C.ink, 0.45); g.stroke(); g.beginPath(); g.arc(0, 0, c.r * 0.6, Math.PI * 0.5, Math.PI * 0.95); g.strokeStyle = light; g.lineWidth = c.r * 0.12; g.lineCap = 'round'; g.stroke(); g.beginPath(); g.arc(0, 0, c.r * 0.6, Math.PI * 1.5, Math.PI * 1.95); g.stroke(); g.lineCap = 'butt'; }); }
const shell = '#F2937A';
function cargoThing(g, c, pose) {
  if (c.k === 'ball') return ball(g, c, pose); if (c.k === 'crate') { if (c.feet || c.hanger) at(g, pose, () => { for (const s of cargoShapes(c).slice(1)) { outline(g, s.pts); g.fillStyle = mx(C.cargo, s.behind ? C.bg : C.ink, 0.45); g.fill(); g.lineWidth = 0.014; g.strokeStyle = mx(C.cargo, C.ink, 0.45); g.stroke(); } }); return crate(g, c, pose); }
  at(g, pose, () => { const fill = c.metal ? mx(C.steel, '#FFFFFF', 0.2) : c.k === 'stone' ? C.cargo : shell; for (const s of cargoShapes(c).reverse()) { outline(g, s.pts, c.k === 'egg' ? c.w * 0.3 : 0.02); g.fillStyle = s.light ? mx(fill, C.ink, 0.3) : fill; g.fill(); g.lineWidth = c.metal ? 0.035 : 0.018; g.strokeStyle = c.metal ? C.cargo : mx(C.cargo, C.ink, 0.45); g.stroke(); }
    if (c.k !== 'stone') { g.beginPath(); g.ellipse(-c.w * 0.18, c.h * 0.08, c.w * 0.07, c.h * 0.16, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); } });
}
const LOOK = { stone: C.stone, brick: C.brick, wood: C.wood, steel: C.steel };
function prop(g, p, pose) {
  if (p.rope) { const c = Math.cos(pose.a) * p.w / 2, d = Math.sin(pose.a) * p.w / 2; g.beginPath(); g.moveTo(pose.x - c, pose.y - d); g.lineTo(pose.x + c, pose.y + d); g.strokeStyle = C.moveEdge; g.lineWidth = 0.035; g.lineCap = 'round'; g.stroke(); return; } // carries the pull, nothing lands on it
  const fill = LOOK[p.look] || C.stone; if (p.k === 'ball') return ball(g, p, pose, fill, mx(fill, '#FFFFFF', 0.5));
  at(g, pose, () => { for (const s of propShapes(p)) { outline(g, s.pts, p.k === 'stone' ? 0 : 0.02); g.fillStyle = fill; g.fill(); if (p.look === 'wood') { g.fillStyle = grain; g.fill(); } g.lineWidth = 0.018; g.strokeStyle = mx(fill, C.ink, 0.5); g.stroke(); } });
}
// Purple things move by themselves. While building, a dashed outline shows where they go.
function mover(g, m, pose, px, preview) {
  const o = m.at || [0, 0], pts = m.pts.map(([x, y]) => [x - o[0], y - o[1]]); if (preview && m.to) { g.save(); g.translate(m.to[0], m.to[1]); outline(g, m.pts); g.setLineDash([6 * px, 5 * px]); g.lineWidth = 1.8 * px; g.strokeStyle = C.move; g.stroke(); g.restore(); g.setLineDash([]); }
  at(g, pose, () => { outline(g, pts, 0.02); g.fillStyle = m.metal ? C.steel : C.move; g.fill(); g.lineWidth = Math.max(0.03, 1.6 * px); g.strokeStyle = C.moveEdge; g.stroke(); if (m.k === 'spin') { ring(g, 0, 0, 0.07); g.fillStyle = C.ui; g.fill(); g.stroke(); } });
}
function girder(g, pts, px) { // steel that belongs to the level: a magnet holds on to it
  const p = ccw(pts); outline(g, p); g.fillStyle = C.steel; g.fill(); g.save(); g.clip(); outline(g, p); g.lineWidth = 0.1; g.strokeStyle = mx(C.steel, '#FFFFFF', 0.3); g.stroke(); g.restore(); outline(g, p); g.lineWidth = Math.max(0.03, 2 * px); g.lineJoin = 'round'; g.strokeStyle = mx(C.steel, C.ink, 0.6); g.stroke();
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = dist(a, b), n = Math.min(80, Math.floor(L / 0.4)); if (!n) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let k = 0; k < n; k++) { const d = L * (k + 0.5) / n; rivet(g, a[0] + u[0] * d - u[1] * 0.075, a[1] + u[1] * d + u[0] * 0.075); } });
}
// A joint that is about to tear out: a ring that goes from orange to red.
function strained(g, q, k, px) { if (k < 0.6) return; ring(g, ...q, 0.1 + 0.05 * Math.min(1, k)); g.lineWidth = Math.max(0.03, 2.5 * px); g.strokeStyle = k > 0.85 ? '#D22B12' : '#F08A1C'; g.stroke(); }
function belt(g, a, b, speed, t) { // chevrons that run the way the belt does
  const L = dist(a, b), n = Math.floor(L / 0.4), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], dir = Math.sign(speed); g.strokeStyle = C.moveEdge; g.lineWidth = 0.035; g.beginPath();
  for (let i = 0; i < n; i++) { const d = ((i * 0.4 + t * speed) % (n * 0.4) + n * 0.4) % (n * 0.4) + 0.2, x = a[0] + u[0] * d, y = a[1] + u[1] * d; for (const k of [1, -1]) { g.moveTo(x - u[0] * 0.05 * dir + u[1] * 0.05 * (1 + k), y - u[1] * 0.05 * dir - u[0] * 0.05 * (1 + k)); g.lineTo(x + u[0] * 0.05 * dir + u[1] * 0.05, y + u[1] * 0.05 * dir - u[0] * 0.05); } } g.stroke();
}
function zoneText(L, sim, x, y) { const hold = L.hold ?? 0; return sim && hold >= 1 && sim.held > 0 && !sim.won ? `Stay ${Math.max(0, hold - sim.held).toFixed(1)}` : L.need && sim ? `${sim.got} of ${L.need}` : L.need ? `Deliver ${L.need}` : sim && L.fit && sim.half ? 'All the way in' : L.goals.length > 1 && L.goalNames ? L.goalNames[L.goals.findIndex(q => q[0] === x && q[1] === y)] : 'Deliver here'; }
export function drawWind(g, view, w, t, on) { const px = 1 / view.z; g.strokeStyle = on ? C.zone : C.major; g.lineWidth = (on ? 2.6 : 1.6) * px; g.lineCap = 'round'; const y0 = view.toWorld(0, view.h)[1], y1 = view.toWorld(0, 0)[1], dir = Math.sign(w.force); g.beginPath(); for (let i = 0; i < 14; i++) { const s = ((i * 0.618) % 1), y = y0 + (y1 - y0) * ((i * 0.37 + 0.45) % 1), span = w.to - w.from, x = w.from + ((s * span + dir * t * (on ? 7 : 0.6)) % span + span) % span; g.moveTo(x, y); g.lineTo(x - dir * (on ? 0.9 : 0.3), y); } g.stroke(); g.lineCap = 'butt'; }

// s: { level, design, sim, sel, bad:Set, grid, handles, ghost, flash, held }
export function draw(view, s) {
  const { g, dpr, z, w, h } = view, px = 1 / z; if (!hatch) patterns(g);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.bg; g.fillRect(0, 0, view.el.width, view.el.height);
  g.setTransform(dpr * z, 0, 0, -dpr * z, dpr * (w / 2 - view.x * z), dpr * (h / 2 + view.y * z));
  const [x0, y1] = view.toWorld(0, 0), [x1, y0] = view.toWorld(w, h);
  if (s.grid) { // 20 cm lines, bolder every metre
    const lines = (step, col) => { g.beginPath(); for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = Math.ceil(y0 / step) * step; y < y1; y += step) { g.moveTo(x0, y); g.lineTo(x1, y); } g.strokeStyle = col; g.lineWidth = px; g.stroke(); };
    if (z > 34) lines(0.2, C.minor); lines(1, C.major);
  }
  const L = s.level; s.back?.(g);
  for (const [x, y, a, b] of L.goals) { g.fillStyle = s.held ? 'rgba(228,81,47,.3)' : 'rgba(228,81,47,.13)'; g.beginPath(); g.roundRect(x, y, a, b, 0.05); g.fill(); g.setLineDash([0.1, 0.07]); g.lineWidth = Math.max(0.026, 1.6 * px); g.strokeStyle = C.cargo; g.stroke(); g.setLineDash([]); if (!s.small) label(g, x + a / 2, y + b + 10 * px, zoneText(L, s.sim, x, y), 13 * px, '#A83B1E'); }
  if (s.grid && L.zone) for (const [x, y, a, b] of [L.zone, ...(L.zone2 ? [L.zone2] : [])]) { g.fillStyle = 'rgba(42,109,181,.08)'; g.beginPath(); g.roundRect(x, y, a, b, 0.05); g.fill(); g.setLineDash([0.02, 0.055]); g.lineCap = 'round'; g.lineWidth = Math.max(0.022, 1.8 * px); g.strokeStyle = C.zone; g.stroke(); g.setLineDash([]); g.lineCap = 'butt'; label(g, x + 8 * px, y + b - 13 * px, L.zoneName || 'Build zone', 13 * px, '#1F4F86', 600, 'left'); }
  if (L.wind) drawWind(g, view, L.wind, s.sim?.t || 0, s.sim?.windy); // before the ground, which hides what is under it
  for (const q of L.solids) { const p = q.pts; if (q.metal) { girder(g, p, px); continue; } outline(g, p); g.fillStyle = C.ground; g.fill(); g.fillStyle = hatch; g.fill(); if (q.line) { g.beginPath(); p.slice(...q.line).forEach((a, i) => i ? g.lineTo(...a) : g.moveTo(...a)); } g.lineWidth = Math.max(0.04, 2 * px); g.strokeStyle = C.edge; g.lineJoin = 'round'; g.stroke(); if (q.friction < 0.2 && !q.belt) { g.strokeStyle = C.ice; g.lineWidth = Math.max(0.07, 3.5 * px); g.stroke(); } q.edges?.forEach((e, i) => { const a = p[i], b = p[(i + 1) % p.length]; if (e.friction < 0.2) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = C.ice; g.lineWidth = Math.max(0.07, 3.5 * px); g.stroke(); } if (e.belt && dist(a, b) > 0.5) belt(g, a, b, e.belt, s.sim?.t || 0); }); if (q.belt) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (Math.abs(a[1] - b[1]) < 0.02 && Math.abs(a[0] - b[0]) > 0.5 && a[1] > Math.max(...p.map(e => e[1])) - 0.02) belt(g, a[0] < b[0] ? a : b, a[0] < b[0] ? b : a, q.belt, s.sim?.t || 0); }); }
  s.under?.(g, px);
  const T = s.sim?.t || 0; (L.movers || []).forEach((m, i) => mover(g, m, s.sim ? s.sim.mover(i) : { x: (m.at || [0, 0])[0], y: (m.at || [0, 0])[1], a: 0 }, px, !s.sim));
  (L.buttons || []).forEach((b, i) => { const [x, y, w, h] = b.at, on = s.sim?.buttons[i], [bx, by, bw, bh] = b.side ? (b.side > 0 ? [x + w - (on ? 0.04 : 0.1), y, on ? 0.04 : 0.1, h] : [x, y, on ? 0.04 : 0.1, h]) : b.top ? [x, y + h - (on ? 0.04 : 0.1), w, on ? 0.04 : 0.1] : [x, y, w, on ? 0.04 : 0.1]; g.beginPath(); g.roundRect(bx, by, bw, bh, 0.02); g.fillStyle = on ? C.arrow : C.move; g.fill(); g.lineWidth = Math.max(0.02, 1.4 * px); g.strokeStyle = C.moveEdge; g.stroke(); });
  (L.props || []).forEach((p, i) => { if (!s.sim ? !p.t : s.sim.out(i)) prop(g, p, s.sim ? s.sim.prop(i) : { x: p.x, y: p.y, a: p.a || 0 }); });
  for (const l of L.links || []) if (l.a == null && !l.slide) { pin(g, l.at, 0.06); if (l.oneWay) arc(g, l.at, 0.45, l.oneWay); } else if (l.coil) { const q = L.props[l.b], y1 = (s.sim ? s.sim.prop(l.b).y : q.y) - l.coil.top, [x, y0] = l.coil.foot, w = l.coil.w, n = 7; g.beginPath(); g.moveTo(x - w, y0); for (let i = 1; i <= n; i++) g.lineTo(x + (i % 2 ? w : -w), y0 + (y1 - y0) * i / n); g.strokeStyle = C.moveEdge; g.lineWidth = 0.07; g.lineJoin = 'round'; g.stroke(); }
  for (const w of L.win || []) if (w.k === 'below') { g.setLineDash([0.14, 0.09]); g.strokeStyle = C.cargo; g.lineWidth = Math.max(0.03, 2 * px); g.beginPath(); g.moveTo(w.x[0], w.y); g.lineTo(w.x[1], w.y); g.stroke(); g.setLineDash([]); label(g, ...(w.at || [(w.x[0] + w.x[1]) / 2, w.y + 9 * px]), w.say || 'Everything below this line', 13 * px, '#A83B1E'); }
  for (const q of L.anchors || []) { ring(g, ...q, 0.085); g.fillStyle = C.zone; g.fill(); g.lineWidth = 0.02; g.strokeStyle = '#173F6B'; g.stroke(); ring(g, ...q, 0.035); g.fillStyle = C.ui; g.fill(); }
  L.cargo.forEach((c, i) => cargoThing(g, c, s.sim ? s.sim.cargo(i) : { x: c.x, y: c.y, a: c.a || 0 }));

  const d = s.design, pose = new Map(d.parts.map(p => [p.id, s.sim ? s.sim.part(p.id) : p])), end = e => { if (!e.p) return [e.x, e.y]; const p = pose.get(e.p); return toWorld(p, [e.x, e.y]); };
  for (let l = 0; l < 3; l++) {
    g.globalAlpha = s.flash != null && s.flash !== l ? 0.25 : 1;
    for (const p of d.parts) if (p.l === l && p.k === 'p') isMagnet(p) ? magnet(g, p, pose.get(p.id), { bad: s.bad?.has(p.id), on: s.sim ? s.sim.magnets.find(m => m.p.id === p.id).on : null, t: s.calm ? 0.3 : T }) : plate(g, p, pose.get(p.id), { bad: s.bad?.has(p.id) });
    for (const c of d.cyls) if (c.l === l && !s.sim?.gone.has(c.id)) cylinder(g, end(c.a), end(c.b), c.len, { tag: c.mode === 'live' ? LEVERS[c.lever] : null, sel: s.sel?.t === 'cyl' && s.sel.id === c.id });
    for (const p of d.parts) if (p.l === l && p.k === 'w') wheel(g, p, pose.get(p.id), { bad: s.bad?.has(p.id) });
  }
  g.globalAlpha = 1; if (L.breaks && s.sim) for (const c of d.cyls) if (!s.sim.gone.has(c.id)) for (const e of [c.a, c.b]) if (e.p) strained(g, end(e), s.sim.strain(c.id), px);
  if (s.sel?.t === 'part') { const p = d.parts.find(q => q.id === s.sel.id); if (p) { at(g, pose.get(p.id), () => { if (p.k === 'w') ring(g, 0, 0, p.r); else outline(g, p.pts, 0.05); g.lineWidth = 3 * px; g.strokeStyle = C.zone; g.stroke(); }); } }
  for (const j of d.joints) {
    if (s.sim?.gone.has(j.id)) continue; const q = end(j.at[0]);
    if (j.k === 'motor') { const wl = j.at.map(e => d.parts.find(p => p.id === e.p)).find(p => p?.k === 'w'), r = wl ? Math.max(0.06, Math.min(0.12, wl.r * 0.38)) : 0.09; const b = j.at[1].p ? pose.get(j.at[1].p).a - (s.sim ? d.parts.find(p => p.id === j.at[1].p).a : pose.get(j.at[1].p).a) : 0; motor(g, q, r, j.dir, j.dir > 0 ? -b : b); if (j.mode === 'live' && !s.sim) tag(g, q[0] + r + 0.05, q[1] + r + 0.05, LEVERS[j.lever]); }
    else if (j.k === 'weld') weld(g, q); else pin(g, q);
    if (L.breaks && s.sim && j.k !== 'weld') strained(g, q, s.sim.strain(j.id), px);
    if (s.sel?.t === 'joint' && s.sel.id === j.id) { ring(g, ...q, 0.13); g.lineWidth = 3 * px; g.strokeStyle = C.zone; g.stroke(); }
  }
  if (!s.sim && !s.small) for (const p of d.parts) if (isMagnet(p) && p.mode === 'live') { const q = toWorld(pose.get(p.id), [0, magnetSize(p) * 0.25]); tag(g, ...q, LEVERS[p.lever]); }
  for (const p of d.parts) if (p.hold && !s.sim) { const q = pose.get(p.id); lock(g, px, q.x, q.y); }
  s.over?.(g, px, end);
}
// Handles are drawn in screen pixels so they stay finger-sized at any zoom.
export const dot = (g, px, [x, y], r = 8, fill = C.zone, line = C.ui) => { ring(g, x, y, r * px); g.fillStyle = fill; g.fill(); g.lineWidth = 2.2 * px; g.strokeStyle = line; g.stroke(); };
export const diamond = (g, px, [x, y], r = 9) => { g.beginPath(); g.moveTo(x, y + r * px); g.lineTo(x + r * px, y); g.lineTo(x, y - r * px); g.lineTo(x - r * px, y); g.closePath(); g.fillStyle = C.ui; g.fill(); g.lineWidth = 2.2 * px; g.strokeStyle = C.zone; g.stroke(); };
export { jointPos, endPos };

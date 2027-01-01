// The sliders in the settings panel, made for a thumb on a phone. A finger moves the value along with it, wherever it touches, so nothing jumps and scrolling past changes nothing.
// A long range starts short (data-first) and grows while the slider is held at its right end, up to data-full. The buttons beside it go one step at a time, faster when held.
const EDGE = 8, SLOP = 6; // half a thumb; how far a finger moves before it counts
const even = (el, v) => +(+el.min + Math.round((v - el.min) / el.step) * el.step).toFixed(6);
// How far the range should go for this value: short for the usual ones, and always with room on the right for the rest.
export const roomFor = (v, min, first, full) => first >= full || v <= min + (first - min) * 0.85 ? Math.min(first, full) : Math.min(full, min + (v - min) / 0.7);
const refit = el => { const { first, full } = el.dataset; if (full) el.max = even(el, roomFor(+el.value, +el.min, +first, +full)); };

export function sliders(root) {
  let drag = null, press = null; const fire = (el, k) => el.dispatchEvent(new Event(k, { bubbles: true })), at = el => (el.value - el.min) / (el.max - el.min || 1);
  const put = (el, v) => { const was = el.value; el.value = v; if (el.value === was) return true; const want = +el.value; fire(el, 'input'); return Math.abs(el.value - want) < el.step / 2; }; // false: it could not go that far
  const place = d => { if (!put(d.el, +d.el.min + d.t * (d.el.max - d.el.min)) && !d.mouse) d.t = at(d.el); d.changed = true; };
  const step = (el, by) => { const v = even(el, +el.value + by * el.step); if (v > +el.max && +el.dataset.full > +el.max) el.max = even(el, roomFor(v, +el.min, +el.dataset.first, +el.dataset.full)); put(el, v); };

  function grow(now) { // held at the right end: more range, slowly enough to stop where you want
    const d = drag; if (!d) return; d.frame = requestAnimationFrame(grow); const el = d.el, dt = Math.min(0.05, (now - d.now) / 1000); d.now = now;
    if (d.t < 1 || at(el) < 0.999 || !(+el.dataset.full > +el.max)) { d.wait = 0.4; return; } if ((d.wait -= dt) > 0) return;
    d.max = Math.min(+el.dataset.full, +el.min + ((d.max > el.max - el.step ? d.max : +el.max) - el.min) * Math.exp(0.8 * dt)); const m = even(el, d.max); if (m <= +el.max) return; el.max = m; put(el, m); d.changed = true;
  }
  root.addEventListener('pointerdown', e => {
    if (e.button || drag || press) return; const b = e.target.closest('[data-by]'), run = e.target.closest('.run'); if (!b && !run) return; const el = (b ? b.parentNode : run).querySelector('input'); (b || run).setPointerCapture(e.pointerId);
    if (b) { const again = () => { step(el, press.by); press.n++; press.timer = setTimeout(again, Math.max(30, 120 - press.n * 5)); }; press = { id: e.pointerId, el, by: +b.dataset.by, n: 0, timer: setTimeout(again, 380) }; return; }
    const box = el.getBoundingClientRect(), mouse = e.pointerType === 'mouse'; drag = { id: e.pointerId, el, mouse, x: e.clientX, left: box.left + EDGE, w: box.width - 2 * EDGE, t: at(el), on: mouse, log: [], wait: 0.4, max: +el.max, now: performance.now() };
    if (mouse) { e.preventDefault(); el.focus({ preventScroll: true }); drag.t = Math.max(0, Math.min(1, (e.clientX - drag.left) / drag.w)); place(drag); } drag.frame = requestAnimationFrame(grow);
  });
  root.addEventListener('pointermove', e => {
    const d = drag; if (d?.id !== e.pointerId) return; if (!d.on) { if (Math.abs(e.clientX - d.x) < SLOP) return; d.on = true; d.x += Math.sign(e.clientX - d.x) * SLOP; }
    d.t = Math.max(0, Math.min(1, d.mouse ? (e.clientX - d.left) / d.w : d.t + (e.clientX - d.x) / d.w)); d.x = e.clientX; place(d); d.log.push({ now: e.timeStamp, x: d.x, v: d.el.value, max: d.el.max });
  });
  const end = e => {
    if (press?.id === e.pointerId) { const p = press; clearTimeout(p.timer); press = null; if (!p.n && e.type === 'pointerup') { step(p.el, p.by); p.n = 1; } if (p.n) { refit(p.el); fire(p.el, 'change'); } return; }
    const d = drag; if (d?.id !== e.pointerId) return; cancelAnimationFrame(d.frame); drag = null; if (!d.changed) return;
    if (!d.mouse) { const q = d.log.findLast(q => q.now < e.timeStamp - 90); if (q && Math.abs(q.x - d.x) <= 4 && q.max === d.el.max) put(d.el, q.v); } // a finger rolls a little when it lifts: that was not meant
    refit(d.el); fire(d.el, 'change');
  };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  root.addEventListener('click', e => { const b = e.target.closest('[data-by]'); if (b && !e.detail) { const el = b.parentNode.querySelector('input'); step(el, +b.dataset.by); refit(el); fire(el, 'change'); } }); // by keyboard
  root.addEventListener('change', e => { if (e.isTrusted && e.target.matches('input[type=range]')) refit(e.target); }); // the arrow keys
}

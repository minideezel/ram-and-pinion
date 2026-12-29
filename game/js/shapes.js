// Outlines of everything a level can contain, in the thing's own coordinates (origin = middle of its main body).
// Used by the physics and by the drawing, so what you see is what collides.
export const KNOB = [0.24, 0.3, 0.37, 0.23]; // crate knob cap: half width, underside, top, and how low its drooping ends reach (all above the crate)
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const oval = (w, h, n = 8, top = 1) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2, y = Math.sin(a); return [Math.cos(a) * w / 2 * (y > 0 ? 1 - (1 - top) * y : 1), y * h / 2]; });
// A stone is a lumpy six-sided shape. seed keeps every phone's stones identical.
export const stone = (r, seed = 1) => Array.from({ length: 6 }, (_, i) => { const a = (i + 0.3 * ((seed * 7 + i * 5) % 4) / 4) / 6 * Math.PI * 2, q = r * (0.86 + 0.14 * ((seed * 13 + i * 11) % 5) / 4); return [Math.cos(a) * q, Math.sin(a) * q]; });

// -> list of { pts } or { r }, light: true marks small add-ons that should not weigh much
export function cargoShapes(c) {
  if (c.k === 'ball') return [{ r: c.r }]; if (c.k === 'stone') return [{ pts: stone(c.r, c.seed) }];
  if (c.k === 'egg') return [{ pts: oval(c.w, c.h, 8, 0.78) }];
  const w = c.w / 2, h = c.h / 2;
  if (c.k === 'vase') return [{ pts: [[-w * 0.6, -h], [w * 0.6, -h], [w, -h * 0.35], [w * 0.9, h * 0.25], [w * 0.35, h * 0.55], [-w * 0.35, h * 0.55], [-w * 0.9, h * 0.25], [-w, -h * 0.35]] }, { pts: box(-w * 0.45, h * 0.5, w * 0.45, h), light: true }];
  if (c.k === 'bottle') return [{ pts: box(-w, -h, w, h * 0.45) }, { pts: [[-w, h * 0.45], [w, h * 0.45], [w * 0.4, h * 0.65], [w * 0.4, h], [-w * 0.4, h], [-w * 0.4, h * 0.65]], light: true }];
  const out = [{ pts: box(-w, -h, w, h) }];
  if (c.knob) { out.push({ pts: box(-0.04, h, 0.04, h + KNOB[1]), light: true }, { pts: box(-KNOB[0], h + KNOB[1], KNOB[0], h + KNOB[2]), light: true }); for (const x of [-KNOB[0], KNOB[0] - 0.05]) out.push({ pts: box(x, h + KNOB[3], x + 0.05, h + KNOB[1] + 0.01), light: true }); }
  if (c.feet) for (const s of [-1, 1]) out.push({ pts: box(s > 0 ? w - 0.1 : -w, -h - c.feet, s > 0 ? w : -w + 0.1, -h), light: true, behind: true }); // stands on two legs; machine parts pass in front of them, so forks fit underneath
  if (c.hanger) out.push({ pts: box(-0.05, h, 0.05, h + 0.62), light: true }, { pts: box(-0.05, h + 0.52, 0.4, h + 0.62), light: true }, { pts: box(0.32, h + 0.3, 0.4, h + 0.55), light: true }); // hook that hangs over a peg on its right
  return out;
}
export const propShapes = p => p.k === 'ball' ? [{ r: p.r }] : p.k === 'stone' ? [{ pts: stone(p.r, p.seed) }] : p.k === 'box' ? [{ pts: box(-p.w / 2, -p.h / 2, p.w / 2, p.h / 2) }] : p.polys.map(pts => ({ pts })); // 'poly': several outlines in local coordinates
export const spread = c => c.k === 'ball' || c.k === 'stone' ? c.r : Math.hypot(c.w, c.h) / 2;

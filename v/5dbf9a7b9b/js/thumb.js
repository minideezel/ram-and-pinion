// Small still pictures of a machine or a level, for lists.
import { View, draw } from './render.js'; import * as M from './model.js';
const NOTHING = { solids: [], cargo: [], goals: [] };
export function thumb(canvas, { design, ...level }, box) {
  const v = new View(canvas), d = design || M.emptyDesign(); v.resize(); if (v.w < 2) return; if (!box) { const q = d.parts.flatMap(p => M.extent(p)); if (!q.length) return; const xs = q.map(a => a[0]), ys = q.map(a => a[1]); box = [Math.min(...xs) - 0.1, Math.min(...ys) - 0.1, Math.max(...xs) + 0.1, Math.max(...ys) + 0.1]; }
  v.fit(box); v.z = Math.min(v.z, 60); draw(v, { level: level.solids ? level : NOTHING, design: d, sim: null, grid: false, small: true });
}

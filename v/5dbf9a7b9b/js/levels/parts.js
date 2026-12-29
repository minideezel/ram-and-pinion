// Shorthand for writing levels. Metres, y up; crate() stands on the given height, ball() is placed by its middle.
// The ground carries on past both ends and far down, so no screen shape ever shows its edge.
export const floor = (pts, depth = -30) => { const [a, b] = [pts[0], pts.at(-1)]; return { pts: [[a[0] - 40, a[1]], ...pts, [b[0] + 40, b[1]], [b[0] + 40, depth], [a[0] - 40, depth]] }; };
export const block = (x, y, w, h) => ({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] });
// Like floor() but stops at both ends, for ground made of several stretches. Its ends dip under the neighbours, so there is no seam to catch on.
export const land = (pts, o = {}) => { const a = pts[0], b = pts.at(-1), e = o.lip ?? 0.3, q = [[a[0] - e, a[1] - 0.12], ...pts, [b[0] + e, b[1] - 0.12]]; return { line: [1, pts.length + 1], pts: [...q, [q.at(-1)[0], -30], [q[0][0], -30]], ...o }; };
export const crate = (x, y, w, h, mass, o = {}) => ({ k: 'crate', x, y: y + h / 2, w, h, mass, ...o });
export const ball = (x, y, r = 0.3, mass = 8, o = {}) => ({ k: 'ball', x, y, r, mass, ...o });
export const stones = (x, y, cols, rows, r, mass, o = {}) => Array.from({ length: cols * rows }, (_, i) => { const row = Math.floor(i / cols), c = i % cols; return { k: 'stone', x: x + (c + (row % 2 ? 0.5 : 0)) * r * 2.02, y: y + r + row * r * 1.85, r, mass, seed: i + 1, a: i * 1.3 % 6, ...o }; });
export const rock = (x, y, r, mass, o = {}) => ({ k: 'stone', x, y, r, mass, look: 'stone', ...o });
export const box = (x, y, w, h, mass, o = {}) => ({ k: 'box', x: x + w / 2, y: y + h / 2, w, h, mass, look: 'wood', ...o }); // by its lower left corner
export const drum = (x, y, r, mass, o = {}) => ({ k: 'ball', x, y: y + r, r, mass, look: 'wood', ...o });

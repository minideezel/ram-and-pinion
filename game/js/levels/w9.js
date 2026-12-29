// World 9, Thin Air
import { floor, land, block, crate, ball, stones, rock, box, drum } from './parts.js';
const stairs = (x, y, n, rise, run) => Array.from({ length: n }, (_, i) => [[x + i * run, y + i * rise], [x + i * run, y + (i + 1) * rise]]).flat().map(q => q.map(v => Math.round(v * 100) / 100));
// planks hinged end to end between two banks, hanging in an arc. every: only each nth one is a plank, the rest is rope
const bridge = (x0, x1, y, n, len, every = 1, mass = 4) => { const c = (x1 - x0) / n / len; let lo = 1e-4, h = Math.PI / n; for (let i = 0; i < 50; i++) { const m = (lo + h) / 2; if (Math.sin(m * n) / (n * Math.sin(m)) > c) lo = m; else h = m; } const node = [[x0, y]]; for (let i = 0; i < n; i++) { const a = -h * (n - 1 - 2 * i), q = node.at(-1); node.push([q[0] + len * Math.cos(a), q[1] + len * Math.sin(a)]); }
  return { props: Array.from({ length: n }, (_, i) => ({ k: 'box', x: (node[i][0] + node[i + 1][0]) / 2, y: (node[i][1] + node[i + 1][1]) / 2, a: -h * (n - 1 - 2 * i), friction: 0.8, ...(i % every ? { w: len, h: 0.04, mass: 1.5, rope: true } : { w: len - 0.02, h: 0.1, mass, look: 'wood' }) })), links: node.map((at, i) => ({ a: i ? i - 1 : null, b: i < n ? i : i - 1, at })).map((l, i) => i === n ? { a: null, b: n - 1, at: l.at } : l) }; };
export const W9 = {
  81: { view: [-0.8, -0.8, 17, 6.8], zone: [0, 0, 3.8, 1.6], solids: [floor([[-6, 0], ...stairs(4.6, 0, 8, 0.4, 0.65), [14.6, 3.2], [14.6, 4.6], [20, 4.6]])], cargo: [crate(1.9, 1.62, 0.7, 0.55, 18)], goals: [[10.6, 3.2, 4, 1.9]],
    tip: 'A round wheel can not climb a step this high. Draw a wheel with legs, or put three wheels on a triangle.' },
  82: { view: [-2.8, -2.6, 22.6, 7.6], zone: [-2, 0, 4, 1.8], solids: [floor([[-6, 0], [5.4, 0], [6, 0.02], [6.6, 0.09], [7.2, 0.2], [7.8, 0.36], [8.3, 0.53], [8.8, 0.72], [8.8, -9], [13.8, -9], [13.8, -0.4], [14.2, -0.5], [19.4, -0.5], [19.4, 1.2], [24, 1.2]])], cargo: [crate(0, 1.82, 0.7, 0.55, 14)], goals: [[14, -0.5, 5.4, 2]], hold: 1,
    tip: 'Speed is wheel size times motor speed. In the air, a change of wheel speed tips the machine.' },
  83: { view: [-0.8, -0.8, 17.6, 8.6], zone: [0, 0, 4.4, 3.4], solids: [floor([[-6, 0], [20, 0]]), block(13, 0, 0.15, 1.2), block(15.4, 0, 0.15, 2.6)], anchors: [[2.3, 1.6], [1.6, 0.2], [3, 0.2]], cargo: [ball(0.8, 1.01, 0.2, 4)], goals: [[13.15, 0, 2.25, 1.1]],
    tip: 'Let go of the lever and the arm stops, but the ball does not.' },
  84: { view: [-0.8, -1.8, 16.6, 5.6], zone: [0, 0, 4.4, 1.5], solids: [floor([[-6, 0], [4.4, 0], [4.4, -9], [11.6, -9], [11.6, 0], [15.4, 0], [15.4, 1.6], [22, 1.6]]), ...[6.2, 8, 9.8].map(x => block(x - 0.1, -0.2, 0.2, 0.2))], cargo: [crate(2.2, 1.06, 0.7, 0.5, 25)], goals: [[11.8, 0, 3.6, 2]],
    tip: 'Never leave a bar before you reach the next one. Something longer than the gap helps.' },
  85: { view: [-0.8, -1.8, 18.4, 6], zone: [0, 0, 4.4, 2.2], solids: [floor([[-6, 0], [4.6, 0], [4.6, -9], [13.4, -9], [13.4, 0], [17.2, 0], [17.2, 1.6], [22, 1.6]]), ...[[5.5, 0], [6.6, 0.06], [7.3, -0.05], [8.5, 0.08], [9.4, 0], [10.6, 0.06], [11.4, 0], [12.5, 0.05]].map(([x, y]) => ({ pts: [[x - 0.08, -9], [x + 0.08, -9], [x + 0.08, y - 0.04], [x + 0.04, y], [x - 0.04, y], [x - 0.08, y - 0.04]] }))], cargo: [crate(2.2, 1.09, 0.7, 0.5, 20)], goals: [[13.6, 0, 3.6, 2]], kit: { motor: 1, plate: 12 },
    tip: 'Two long feet on two equal cranks step in turn. A rod between the cranks keeps them in step.' },
  86: { view: [-0.8, -0.8, 18.4, 6], zone: [0, 0, 4.2, 2.4], solids: [floor([[-6, 0], [5, 0], [5, 0.25], [8.8, 0.25], [8.8, 0.5], [16.4, 0.5], [16.4, 2.1], [21, 2.1]])], cargo: [crate(2.1, 0.9, 1.4, 1.4, 9)], wind: { from: 4.6, to: 13, force: -300, on: 1.6, off: 1 }, goals: [[13.2, 0.5, 3.2, 2.2]],
    tip: 'The gusts push against the crate, not your machine. Hold it from behind, higher than its middle.' },
  87: { view: [-3.6, -0.8, 12, 7], zone: [1, 0, 2.6, 2.2], solids: [floor([[-6, 5.6], [1, 5.6], [1, 0], [3.6, 0], [3.6, 5.6], [10, 5.6]])], cargo: [crate(2.25, 1.8, 0.7, 0.45, 20)], goals: [[1.2, 4.4, 2.2, 1.5]],
    tip: 'A strut that points down at the wall jams tighter the more it carries. The wheels on the two walls turn opposite ways.' },
  88: { view: [-0.8, -2.6, 17.6, 6.6], zone: [0, 0, 4.2, 1.8], solids: [floor([[-6, 0], [4.4, 0], [4.4, -9], [12.4, -9], [12.4, 0], [16, 0], [16, 1.6], [21, 1.6]])], ...bridge(4.4, 12.4, -0.05, 19, 0.443, 3), cargo: [crate(2.08, 0.92, 0.55, 0.9, 30)], goals: [[12.8, 0, 3.2, 2.2]],
    tip: 'Most of the planks are gone. Use wheels too big to drop through, or so many that some always stand on wood.' },
  89: { view: [-0.8, -0.8, 14, 7.6], zone: [0, 0, 5, 3.4], solids: [floor([[-6, 0], [6.6, 0], [6.6, 3], [7, 3], [7, 0], [12.4, 0], [12.4, 2.4], [18, 2.4]])], anchors: [[2.7, 1.9], [2.2, 0.2], [3.6, 0.2]], cargo: [ball(0.86, 1.02, 0.2, 3)], goals: [[7.1, 0, 5.2, 1.4]], kit: { plate: 4, wheel: 1 },
    tip: 'A heavy plate on the short end drops, the ball on the long end flies. Something has to stop the arm.' },
  90: { view: [-0.8, -0.8, 20, 8.6], zone: [0, 0, 4.2, 1.8], solids: [floor([[-6, 0], [4.6, 0], [5, 0.35], [5.3, 0.25], [6, 0.85], [6.5, 0.8], [6.8, 1.25], [7.6, 1.5], [7.9, 1.95], [8.4, 1.9], [9, 2.5], [9.2, 2.5], [9.4, 1.9], [9.9, 1.9], [10.1, 2.7], [10.8, 3], [11.2, 3.5], [11.7, 3.45], [12.2, 4], [12.9, 4.3], [13.3, 4.8], [13.8, 4.75], [14.2, 5.2], [16.8, 5.2], [17.2, 4.6], [22, 3]])], cargo: [crate(2.3, 0.94, 0.7, 0.55, 25)], goals: [[14.3, 5.2, 2.4, 1.4]],
    tip: 'Long legs, a long body and the load in the middle. Slow is fine.' },
};

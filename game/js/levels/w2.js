// World 2, Rough Ground
import { floor, land, crate, ball, rock } from './parts.js';
const ripple = (x0, x1, amp, len) => Array.from({ length: Math.round((x1 - x0) / len * 8) + 1 }, (_, i) => [x0 + i * len / 8, amp * (1 - Math.cos(i * Math.PI / 4))]);
const bumps = (xs, h, w) => xs.flatMap(x => [[x, 0], [x + w * 0.35, h], [x + w * 0.65, h], [x + w, 0]]);
export const W2 = {
  11: { view: [-0.8, -0.9, 15, 5], zone: [0, 0, 3.8, 2], solids: [floor([[-6, 0], [7.2, 0], [9.6, 0.7], [10.2, 0.7], [10.2, -0.1], [12.6, -0.1], [12.6, 1.8], [17, 1.8]])], cargo: [4.4, 5, 5.6].map(x => ball(x, 0.22, 0.22, 4)), goals: [[10.2, -0.1, 2.4, 1.3]],
    tip: 'Tap a plate, then pull the dot in the middle of an edge to make a new corner.' },
  12: { view: [-0.8, -0.8, 15.4, 5.2], zone: [0, 0, 3.8, 2.2], solids: [floor([[-6, 0], ...bumps([4.6, 6.1, 7.6, 9.1], 0.38, 0.62), [13.6, 0], [13.6, 1.4], [18, 1.4]])], cargo: [crate(1.9, 2.3, 0.7, 0.5, 15)], goals: [[10.8, 0, 2.8, 2.2]],
    tip: 'A wheel climbs a bump more easily when it is much bigger than the bump.' },
  13: { view: [-0.8, -0.8, 15.6, 5.2], zone: [0, 0, 3.8, 2], solids: [land([[-46, 0], [5.6, 0]]), land([[5.6, 0], [10, 0.35]], { friction: 0.03 }), land([[10, 0.35], [13.4, 0.35], [13.4, 1.75], [60, 1.75]])], cargo: [crate(4.6, 0, 0.9, 0.7, 20)], goals: [[11.2, 0.35, 2.2, 1.4]],
    tip: 'The pale stretch is slick. Weight helps, and so does a motor on every wheel.' },
  14: { view: [-0.8, -1.4, 12.4, 5], zone: [0, 0, 4.6, 2], solids: [floor([[-6, 0], [5, 0], [5, -0.5], [6.4, -0.5], [8, 0], [10.6, 0], [10.6, 1.2], [15, 1.2]])], cargo: [crate(5.95, -0.5, 0.6, 0.4, 14)], goals: [[8.2, 0, 2.4, 1.3]],
    tip: 'An arm on a pin drops into the notch by itself. Give it an end that reaches behind the crate.' },
  15: { view: [-0.8, -0.8, 13.4, 4.8], zone: [0, 0, 3.8, 2], solids: [floor([[-6, 0], [12.2, 0], [12.2, 1.2], [17, 1.2]])], cargo: [crate(4.6, 0, 0.9, 0.7, 22)], goals: [[10, 0, 2.2, 1.3]], kit: { plate: 4, motor: 2 },
    tip: 'The more corners a plate has, the rounder it rolls. Rubber grips best.' },
  16: { view: [-0.8, -0.8, 16.6, 5.6], zone: [0, 0, 4.2, 2.4], solids: [floor([[-6, 0], ...ripple(4.8, 12, 0.15, 1.2), [15, 0], [15, 1.4], [19, 1.4]])], cargo: [crate(2.1, 1.5, 0.42, 1.15, 14, { tilt: 45 })], goals: [[12.4, 0, 2.6, 2.6]],
    tip: 'The crate must not tip over. Give it something to lean on.' },
  17: { view: [-0.8, -0.8, 15, 5.4], zone: [0, 0, 3.8, 2.3], solids: [floor([[-6, 0], [5.4, 0], [6.7, 1.15], [8, 0], [13.2, 0], [13.2, 1.4], [18, 1.4]])], cargo: [crate(1.9, 2.4, 0.6, 0.45, 12)], goals: [[10.4, 0, 2.8, 2.2]],
    tip: 'An arched plate leaves room for the ridge between the wheels.' },
  18: { settle: 'props', view: [-0.8, -1.2, 15.4, 5.2], zone: [0, 0, 3.8, 2.3], solids: [floor([[-6, 0], [4.6, 0], [5, -0.75], [10.2, -0.75], [10.6, 0], [13.6, 0], [13.6, 1.4], [18, 1.4]])], cargo: [ball(1.9, 2.6, 0.28, 10)], goals: [[11, 0, 2.6, 2.2]],
    props: Array.from({ length: 34 }, (_, i) => { const row = Math.floor(i / 12), c = i % 12, r = [0.2, 0.17, 0.21, 0.18, 0.15][(i * 3) % 5]; return rock(5.35 + c * 0.41 + (row % 2) * 0.2, -0.52 + row * 0.38, r, 5 + r * 20, { seed: i + 1, a: i, friction: 0.7 }); }),
    tip: 'Loose rocks roll away under a spinning wheel. Go wide and take it easy.' },
  19: { view: [-0.8, -0.8, 14, 5], zone: [0, 0, 4, 2], solids: [floor([[-6, 0], [4.8, 0], [5.6, 0.45], [6.4, 0], [7.2, 0.45], [8, 0], [12.4, 0], [12.4, 1.4], [17, 1.4]])], cargo: [ball(1.2, 2.4, 0.26, 8), crate(2.8, 2.15, 0.6, 0.45, 12)], goals: [[9.2, 0, 3.2, 2]], kit: { plate: 1, corners: 10, wheel: 2, motor: 2 },
    tip: 'Ten corners are enough for two pockets.' },
  20: { view: [-0.6, -0.4, 13.6, 7.4], zone: [0.3, 4.9, 3, 1.4], solids: [{ pts: [[-40, 4.9], [3.4, 4.9], [7.6, 4.3], [7.6, 4.15], [0, 4.7], [0, -30], [-40, -30]] }, { pts: [[10.8, 3.3], [10.8, 7.6], [50, 7.6], [50, -30], [0, -30], [0, 1.1], [3.2, 0.6], [7, 0.3], [10.8, 0.3]] }, { pts: [[3, 2.2], [10.8, 3.3], [10.8, 3.1], [3, 2.05]] }], cargo: [crate(1.8, 6.4, 0.5, 0.45, 10)], goals: [[8.4, 0.3, 2.4, 1.5]],
    tip: 'Hold lever A the other way to drive back. Give the crate high sides to sit between.' },
};

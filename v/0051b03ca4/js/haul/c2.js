// Chapter 2, Harbor: belts, lifts and a ferry boat. From here on joints can tear out, and the shop sells cylinders and aluminum.
import { box } from '../levels/parts.js';
export default {
  name: 'Harbor', idea: 'Belts, lifts and boats. From here on parts can break, and there are cylinders and aluminum to buy.', tools: ['pose', 'plate', 'wheel', 'pin', 'weld', 'motor', 'cylinder'], breaks: true,
  start: { coins: 60, cart: { len: 2.1, wheels: [[0.25, 0.26, 40], [1.85, 0.26, 40]], rpm: 40 } },
  lay(r) {
    r.stretch('The Conveyor', { pay: 15, need: 75.05, say: 'A belt runs against you at 3 meters a second, and a hill follows right behind it.', hint: 'The belt wants a fast gear, the hill wants pull. Both together want a bigger motor.' });
    r.job('crate', 'h1', { to: 3, pay: 30, name: 'A container, dock to dock', say: 'Take a 14 kg container three docks along. 30 coins at every garage it reaches.', box: { w: 0.7, h: 0.45, mass: 14, metal: true } });
    r.to(2).to(7, 0, { belt: -3 }).to(1).to(3, 1).to(2).to(4, -1).bumps(2, 1.6, 0.16).to(4);
    r.stretch('The Dock Lift', { pay: 20, need: 53.68, say: 'A lift, only 1.9 m long, takes you up 2 m. At the top is a curb of 20 cm.', hint: 'It starts a moment after you touch it, so get on quickly. Your whole machine has to fit.' });
    r.to(3).sign('1.9 m', 0.95, 0.9).lift(1.9, 2, 4, 1.8).to(3.5).wall(0.2);
    r.roof(0, 1.2, 2.25, 0.5); { const b = r.button([0.2, 2.1, 0.8, 0.15], { top: true, latch: true }); r.job('button', 'h2', { button: b, pay: 45, name: 'The crane switch', say: 'The switch for the dock crane hangs 2.1 m above the upper dock. Push it.', x: r.x + 0.2, y: r.y + 2.1 }); }
    r.to(3.5).to(8, -2.2).to(4);
    r.stretch('The Ferry Boat', { pay: 20, need: 68.76, say: 'A ferry of 3.2 m crosses the water. Behind it stands a curb of 25 cm.', hint: 'Drive on, stop, and let the boat do the work.' });
    r.to(3).ferry(3.2, 4.4, 6, 1.8).to(4).sign('25 cm', 0.1, 0.8).wall(0.25).to(6).wall(-0.25).to(2);
    r.scrap('h3', [0, 1, 2, 3, 4].map(i => box(i * 0.6, 0, 0.32, 0.26, 5, { look: 'steel' })), 2.8, { name: 'Scrap on the quay', say: 'Five pieces of steel lie on the quay. Each one that arrives at the next garage pays 14 coins.' }); r.to(7);
    r.stretch('The Low Gate', { pay: 30, need: 84.01, say: 'First a roof 1.3 m high, then a switch 1.8 m up that opens the gate below it.', hint: 'Low first, tall later: something has to stand up on the way. An arm on a motor or a cylinder with its own lever does it.' });
    r.to(3).sign('1.3 m high', 2, 2.7).roof(0, 4, 1.3).to(4).to(4.2).roof(0, 2.4, 1.3, 6); { const b = r.button([-0.25, 1.75, 0.25, 0.55], { side: 1, latch: true }); r.move({ k: 'gate', button: b, secs: 0.8, to: [0, 1.25], pts: [[0.5, 0], [0.72, 0], [0.72, 1.28], [0.5, 1.28]] }); } r.sign('Switch', -0.75, 2.45).to(2.4).to(6);
    r.stretch('The Container Yard', { pay: 25, need: 91.42, say: 'Containers in a row. The gaps are up to 1.1 m wide, and the far side is always higher.', hint: 'A long machine with a third axle bridges the gaps. A short one falls in.' });
    r.to(3).to(2.5, 0.6).to(1.5).sign('0.9 m', 0.45, 0.9).gap(0.9, 1.3, 0.14).to(3.4).sign('1.1 m', 0.55, 0.9).gap(1.1, 1.3, 0.14).to(3.4).gap(0.9, 1.3, 0.14).to(2.5).to(4, -1.02).to(4);
    r.stretch('The Breakwater', { pay: 35, need: 89.8, say: 'Twelve meters of square blocks, up to 32 cm high, then a climb.', hint: 'Watch the rings around your joints. Orange means: slower, or stronger material.' });
    r.job('weigh', 'h6', { spot: 6, max: 14, pay: 50, name: 'Light load', say: 'Arrive at the ferry with a machine of 14 kg or less.' });
    r.to(3); let h = 0; for (const [w, y] of [[1.1, 0.22], [0.9, 0.05], [1.2, 0.32], [1, 0.5], [0.8, 0.2], [1.3, 0.48], [0.9, 0.3], [1, 0.6], [1.2, 0.34], [0.9, 0.62], [1.1, 0.3], [0.8, 0]]) { r.wall(+(y - h).toFixed(3)).to(w); h = y; } r.to(3).to(6, 2).to(5).end('Ferry');
  },
};

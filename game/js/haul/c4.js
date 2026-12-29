// Chapter 4, Glass Valley: seesaws, washboard and a rope bridge, with a load of glass if you dare.
import { box } from '../levels/parts.js';
export default {
  name: 'Glass Valley', idea: 'Nothing here is level for long. Halfway waits a crate of glass, and every knock costs money.', tools: ['pose', 'plate', 'wheel', 'pin', 'weld', 'motor', 'cylinder'], breaks: true,
  start: { coins: 120, cart: { len: 2.1, wheels: [[0.25, 0.3, 80], [1.85, 0.3, 80]], rpm: 40 } },
  lay(r) {
    r.stretch('Washboard', { pay: 20, need: 60.92, say: 'Ten ripples in a row, 34 cm high and close together.', hint: 'Slow is smooth. Bigger wheels are smoother still.' });
    r.to(3).bumps(10, 0.95, 0.34).to(4).to(4, 0.6).to(3);
    r.stretch('The Seesaw', { pay: 25, need: 44.6, say: 'A plank on a post is the only way across the gully. Behind it the road goes through a pipe 50 cm high.', hint: 'It tips when you are past the middle, so creep over it. The pipe wants small wheels.' });
    r.to(4).seesaw().to(5).roof(0, 4, 0.5, 1.6).sign('50 cm high', 2, 1.4).to(4).to(3, 0.5).to(3);
    r.stretch('The Half Pipe', { pay: 25, need: 56.16, say: 'Down 3 m and straight up the other side.', hint: 'What you gain on the way down helps on the way up. The rest is power and grip.' });
    r.job('crate', 'g1', { to: 6, pay: 45, harm: 0.06, name: 'Glass, handle with care', say: 'Take a 10 kg crate of glass to the ferry. 45 coins at every garage, less for every hard knock it took.', box: { w: 0.6, h: 0.35, mass: 10, tough: 1.4 } });
    r.to(3).arc(10.5, -3, 26).to(3).arc(6, -1, 16).to(4);
    r.stretch('The Rope Bridge', { pay: 25, need: 61.48, say: 'Eleven planks on ropes, 5.4 m across.', hint: 'It sags and sways. Keep moving, and do not be too heavy.' });
    r.to(4).rope(11).to(6).scrap('g4', [0, 1, 2, 3].map(i => box(i * 0.55, 0, 0.3, 0.3, 6, { look: 'wood' })), 2.5, { name: 'Lost crates', say: 'Four small crates fell off a truck behind the bridge. Each one pays 15 coins at the next garage.' }); r.to(7);
    r.stretch('The Revolving Door', { pay: 30, need: 68.76, say: 'A cross of blades turns in a round doorway. Behind it stands a curb of 26 cm.', hint: 'Follow a blade in and keep its pace. Short machines fit between two blades, long ones get caught.' });
    { const w = 0.06, R = 1.62, X = 4.5, Y = 1.67; r.to(3).shape([[3, 40], [3, 2.6], [3.35, 3], [3.9, 3.3], [4.5, 3.36], [5.1, 3.3], [5.65, 3], [6, 2.6], [6, 40]]).move({ k: 'spin', at: [X, Y], speed: 24, pts: [[-w, -w], [-w, -R], [w, -R], [w, -w], [R, -w], [R, w], [w, w], [w, R], [-w, R], [-w, w], [-R, w], [-R, -w]].map(([a, b]) => [X + a, Y + b]) }).to(9).sign('26 cm', 0.1, 0.8).wall(0.26).to(5); }
    r.stretch('Down to the Coast', { pay: 45, need: 66.68, say: 'Twelve steps down, five steps of 24 cm up, and a long slope to the sea.', hint: 'Every step is a knock. Long machines feel them less, big wheels climb them better.' });
    r.to(3); for (let i = 0; i < 12; i++) r.wall(-0.14).to(0.6); r.to(3); for (let i = 0; i < 5; i++) r.wall(0.24).to(0.9); r.to(2).to(9, -1.8).bumps(2, 1.5, 0.15).to(5).end('Ferry');
    r.job('weigh', 'g6', { spot: 6, max: 15, pay: 60, name: 'Light load', say: 'Arrive at the ferry with a machine of 15 kg or less.' });
  },
};

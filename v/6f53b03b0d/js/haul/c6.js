// Chapter 6, The Pass: ice, wind, tired bridges, and then the summit.
import { box } from '../levels/parts.js';
export default {
  name: 'The Pass', idea: 'Ice, wind and tired bridges. At the end stands a flag.', tools: ['pose', 'plate', 'wheel', 'pin', 'weld', 'motor', 'cylinder', 'magnet'], breaks: true, final: true,
  start: { coins: 240, cart: { len: 2.1, wheels: [[0.25, 0.3, 80], [1.85, 0.3, 80]], rpm: 40 } },
  lay(r) {
    r.stretch('Foothills', { pay: 30, need: 56.16, say: 'Ice on the flat, ice on the first slope, and a snow shed 60 cm high.', hint: 'Take a run at the ice, or drive every wheel. Only small wheels fit into the shed.' });
    r.to(3).to(4, 0.8).ice(5).to(1.5).ice(7, 1.3).to(3).roof(0, 3, 0.6, 0.8).sign('60 cm high', 1.5, 1).to(3).to(4, 1).to(4);
    r.stretch('Tired Bridges', { pay: 30, need: 44.6, say: 'Two old bridges. The first holds 14 kg, the second only 9 kg.', hint: 'What counts is the weight on the bridge at one time. Drop ballast, or be longer than the bridge.' });
    r.to(4).sign('14 kg', 1.2, 1).deck(2.4, 14).to(4).to(4, 1.6).to(2).sign('9 kg', 1.7, 1).deck(3.4, 9).to(6);
    r.stretch('The Wind Gap', { pay: 35, need: 73.52, say: 'Gusts blow down the pass, straight at you.', hint: 'Low machines feel less of it. Between two gusts you have 2 seconds.' });
    r.job('crate', 'p1', { to: 6, pay: 60, name: 'Supplies for the hut', say: 'Take a 14 kg box to the summit. 60 coins at every garage it reaches.', box: { w: 0.6, h: 0.4, mass: 14 } });
    r.to(3).wind(18, -45, 2.5, 2).to(4).to(8, 1.4).to(3).ice(3).to(5).to(3);
    r.scrap('p3', [0, 1, 2, 3].map(i => box(-1.5 + i * 0.5, 0, 0.3, 0.3, 5, { look: 'wood' })), 4.2, { name: 'Firewood', say: 'Four bundles of firewood lie behind the windy part. Each one pays 21 coins at the next garage.' }); r.to(3);
    r.stretch('The Crevasse', { pay: 35, need: 89.64, say: 'A crack in the ice, 1.75 m wide and very deep.', hint: 'Three axles or more, or a long run and a lot of power.' });
    r.job('bridge', 'p4', { x: r.x + 5, y: r.y, w: 1.75, pay: 120, name: 'A bridge over the crevasse', say: 'Lay a loose plate across the crack and leave it there for the next climbers. Pays 120 coins.' }); r.to(5).sign('1.75 m', 0.87, 0.9).gap(1.75, 6, -0.06).to(6).to(4, 0.8).to(4);
    r.stretch('Frozen Steps', { pay: 40, need: 92.2, say: 'Six steps of 22 cm, all of them iced over.', hint: 'Big wheels, low gear and patience.' });
    r.to(4); for (let i = 0; i < 6; i++) r.wall(0.22).ice(1.1); r.to(5).ice(4, -0.4).to(5);
    r.stretch('The Summit', { pay: 100, need: 95, say: 'The last climb: 5 m up, with the wind in your face, and a last step of 32 cm.', hint: 'Everything you have learned, and everything you own.' });
    r.to(4).wind(17, -40, 2, 3).to(5, 1.5).to(5, 2.5).to(2).to(3.5, 1.7).to(1.2).sign('32 cm', 0.1, 0.85).wall(0.32).to(4).end('Summit');
  },
};

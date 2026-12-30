// Chapter 3, The Mine: low roofs, presses and gates that do not wait.
export default {
  name: 'The Mine', idea: 'Low roofs, presses and gates that do not wait. Ore is paid by the piece.', tools: ['pose', 'plate', 'wheel', 'pin', 'weld', 'motor', 'cylinder'], breaks: true,
  start: { coins: 90, cart: { len: 2.1, wheels: [[0.25, 0.26, 40], [1.85, 0.26, 40]], rpm: 40 } },
  lay(r) {
    r.stretch('The Adit', { pay: 20, need: 44.6, say: 'Down into the mountain. The roof is only 60 cm above the road, and the way out is steep.', hint: 'Big wheels do not fit. Let go of the lever and the wheels brake.' });
    r.to(3).shape([[0, 0.6], [2.1, 0.6], [11.1, -2], [15, -2], [15, 6], [0, 6]]).sign('60 cm high', 0.2, 1).to(2).to(9, -2.6).to(4).to(4.5, 1.8).to(4);
    r.stretch('The Ore Pile', { pay: 20, need: 76.6, say: 'A pile of ore has come down on the road.', hint: 'Climb over it or push through. Driven wheels all round help with both.' });
    r.to(5); for (let i = 0; i < 21; i++) { const row = i < 8 ? 0 : i < 15 ? 1 : 2, c = i - [0, 8, 15][row]; r.loose({ k: 'stone', look: 'stone', x: (c + row * 0.8) * 0.33, y: 0.15 + row * 0.27, r: 0.14 + (i * 3 % 4) * 0.012, mass: 4 + i % 3, seed: i + 2, a: i * 1.7 % 6, friction: 0.6, tag: `m2.${i}`, coins: 9 }); }
    r.job('scrap', 'm2', { n: 21, x: r.x, y: r.y + 1, name: 'Ore for the smelter', say: 'Every lump of ore that arrives at the next garage pays 9 coins.' }); r.to(10).to(3, 0.5).to(4);
    r.stretch('Three Presses', { pay: 20, need: 77.45, say: 'Three presses come down every 3 seconds.', hint: 'There is 1.7 m between them. Short machines can wait there, fast ones do not have to.' });
    r.to(4).press(0, 1.1, 0.1).press(2.8, 1.1, 0.55).press(5.6, 1.1, 0.3).to(6.7).to(5);
    r.job('crate', 'm3', { to: 3, pay: 60, name: 'Tools for the shaft', say: 'Bring a 10 kg tool box through the presses to the next garage.', box: { w: 0.5, h: 0.35, mass: 10 } });
    r.stretch('The Quick Gate', { pay: 25, need: 61.48, say: 'A plate in the road opens the gate 8 m further on, up a slope. It closes again in 4 seconds.', hint: 'Fast gear, and full speed before you touch the plate.' });
    r.to(5); { const b = r.button([0, 0, 0.8, 0.12]); r.roof(7.6, 1.2, 2.3, 5); r.move({ k: 'gate', button: b, secs: 0.4, close: 4.2, to: [0, 1.7], pts: [[8, 0.6], [8.25, 0.6], [8.25, 2.32], [8, 2.32]] }); } r.sign('Gate opens', 0.4, 0.8).to(2.4).to(3, 0.6).to(4).to(6);
    r.stretch('The Shaft', { pay: 25, need: 44.6, say: 'A lift of 1.9 m goes up 3 m, into a tunnel 60 cm high with a curb of 12 cm.', hint: 'Short and low at the same time.' });
    r.to(3).sign('1.9 m', 0.95, 0.9).lift(1.9, 3, 6, 1.8).roof(0.6, 1.3, 0.6, 5).roof(1.9, 4.1, 0.72, 5).sign('60 cm high', 0.2, 1).to(3).wall(0.12).to(3); { const b = r.button([-2.4, 0.55, 0.7, 0.05], { top: true, latch: true }); r.job('button', 'm5', { button: b, pay: 50, name: 'The lamp switch', say: 'The switch for the lamps sits under the tunnel roof, 55 cm up.', x: r.x - 2.4, y: r.y + 0.55 }); } r.to(6);
    r.stretch('Daylight', { pay: 40, need: 82.33, say: 'Out again: 4 m up over loose gravel, steeper and steeper, and a curb of 32 cm at the top.', hint: 'Gravel is slippery. Weight over driven wheels helps, and so does low gear.' });
    const g = { friction: 0.24 }; r.to(3).to(4, 1.1, g).to(3.6, 1.5, g).to(4, 1.5, g).to(4).sign('32 cm', 0.1, 0.85).wall(0.32).to(4).to(5).end('Ferry');
    r.job('weigh', 'm6', { spot: 6, max: 14, pay: 60, name: 'Light load', say: 'Arrive at the ferry with a machine of 14 kg or less.' });
  },
};

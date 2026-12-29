# Ram & Pinion

A contraption puzzle game for your phone. Draw plates, pin them together, add wheels, motors, hydraulic cylinders and electromagnets, then use your machine to get the cargo where it needs to be.

**Play it: https://minideezel.github.io/ram-and-pinion/**

It runs in the browser, works offline after the first visit and can be installed: use *Install app* on the level list, or *Add to Home Screen* on an iPhone. Hold the phone sideways.

- **110 levels in eleven worlds**, open in any order. 22 of them are kit levels, where you only get the parts in the box.
- **Hard and Extreme** for every level. Beat Normal to open Hard, beat Hard to open Extreme. The delivery box shrinks until it is barely larger than the cargo, the clock gets tighter, and some cargo has to stay upright or breaks when dropped.
- **Several builds per level.** Tap the level name to add, copy, rename or swap them.
- **Electromagnets** with an On/Off switch. They hold steel parts of your own machine on the same layer, and anything in a level that is made of steel: cargo, beams, trolleys, doors.
- **Workshop.** No goal and no build zone, build anywhere.
- **On a laptop** two fingers on the trackpad move the view and a pinch zooms. With a mouse, the wheel zooms (on a Mac, hold Cmd or Ctrl) and the right button moves the view.
- **Keyboard:** Space plays and goes back to building, R restarts, 1 to 8 pick a tool, C copies, F flips, the arrows move the selected part and drive the levers. Press ? in the game for the whole list.
- **Same settings for several motors, cylinders or magnets:** Copy settings on one, Paste settings on the next, or Same for all.
- **Level creator** under *Community*. Draw the ground, add cargo, lifts, gates, belts and a delivery zone, or start from a copy of any of the 110 levels. Test it, and send the link. The whole level travels inside the link, so there is no account and no server. Machines are shared the same way.

Inspired by Fantastic Contraption and Machinery.

## Running it

There is nothing to build. Serve the `game` folder with any web server:

    node test/browser/serve.mjs game 8000      # http://localhost:8000

`node pack.mjs` makes `dist/`, the version that goes online: the same files in a folder named after their contents, plus the offline worker. `./publish.sh` runs the tests, packs, and pushes `dist/` to the `gh-pages` branch.

## What is where

| | |
|---|---|
| `game/js/sim.js` | the physics world (Box2D v3, fixed 120 steps a second, repeats exactly) |
| `game/js/magnet.js` | what an electromagnet pulls, and when it lets go |
| `game/js/model.js` | what a machine is, and the rules it has to follow |
| `game/js/editor.js`, `pose.js` | building with a finger, and folding a machine by hand |
| `game/js/levels.js`, `levels/` | the 110 levels; `levels/tiers.js` holds the Hard and Extreme rules |
| `game/js/custom.js`, `maker.js` | levels made by players, and the level creator |
| `game/js/app.js`, `ui.js`, `saves.js` | screens, storage, share links, builds |
| `game/solved/` | a recorded machine that beats each of the 330 level versions |
| `solve/` | the scripts that designed those machines and picked the Hard and Extreme rules |
| `test/` | tests |

## Tests

    node test/core.mjs        # geometry and posing
    node test/push.mjs        # cylinder strength
    node test/magnet.mjs      # what magnets hold, and what they leave alone
    node test/custom.mjs      # player-made levels, including damaged and hostile ones
    node test/copies.mjs      # all 330 level versions as a starting point for own ones, beaten by the same machines
    node test/edits.mjs       # thousands of random edits in the level creator
    node test/run.mjs         # replays all 330 recorded machines twice; each must win, repeat exactly and obey the rules

The scripts in `test/browser/` drive the real app and take an address, for example `node test/browser/play.mjs http://localhost:8000/`. They need `npm i puppeteer`; `offline.mjs` and `install.mjs` also need an https address.

## Changing a level

Edit it in `game/js/levels/`, and its machine in `solve/`. Then `node solve/run.mjs <id> --save` records the machine again, `node solve/pars.mjs` updates the star targets, and `node test/run.mjs <id>` checks all three versions of the level.

## License and credits

The game is under the [MIT license](LICENSE). The parts made by others keep their own:

Physics: [Box2D](https://box2d.org) through [box2d3-wasm](https://github.com/Birch-san/box2d3-wasm) (MIT, see `game/vendor`). Typeface: Barlow (SIL Open Font License, see `game/fonts`).

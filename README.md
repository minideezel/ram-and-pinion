# Ram & Pinion

A contraption puzzle game for your phone. Draw plates, pin them together, add wheels, motors, hydraulic cylinders and electromagnets, then use your machine to get the cargo where it needs to be.

**Play it: https://minideezel.github.io/ram-and-pinion/**

It runs in the browser, works offline after the first visit and can be installed: use *Install app* on the level list, or *Add to Home Screen* on an iPhone. Hold the phone sideways.

- **110 levels in eleven worlds**, open in any order. 22 of them are kit levels, where you only get the parts in the box.
- **Hard and Extreme** for every level. Beat Normal to open Hard, beat Hard to open Extreme. The delivery box shrinks until it is barely larger than the cargo, the clock gets tighter, and some cargo has to stay upright or breaks when dropped.
- **Three layers.** Parts on the same layer stop each other, also when they are pinned together. Parts on different layers pass. Only a wheel turns freely against the plate that holds it.
- **Several builds per level.** Tap the level name to add, copy, rename or swap them.
- **Electromagnets** with an On/Off switch. They hold steel parts of your own machine on the same layer, and anything in a level that is made of steel: cargo, beams, trolleys, doors.
- **The Long Haul.** A second way to play: one machine, one road, six chapters. You start with an old cart worth 45 coins and drive to the right from garage to garage. Every garage pays, jobs along the road pay more, and every plate, wheel and motor has its price. Rebuild in the garage as often as you like, sell what you no longer need for 80%, and take your machine along on the ferry to the next chapter. From chapter 2 on, joints break when you ask too much of them.
- **Workshop.** No goal and no build zone, build anywhere.
- **On a laptop** two fingers on the trackpad move the view and a pinch zooms. With a mouse, the wheel zooms (on a Mac, hold Cmd or Ctrl) and the right button moves the view.
- **Keyboard:** Space plays and goes back to building, R restarts, 1 to 8 pick a tool, C copies, F flips, the arrows move the selected part and drive the levers. Press ? in the game for the whole list.
- **Same settings for several motors, cylinders or magnets:** Copy settings on one, Paste settings on the next, or Same for all.
- **Sync between your devices**, if you want it. Tap *Sync devices* on the level list, then scan the code with your phone. No account. Everything is encrypted with that code before it leaves the device, so the server only ever holds scrambled data. The better result wins, a build changed on both devices is kept twice, and without a connection the game just syncs later.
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
| `game/js/slider.js` | the sliders in the settings, made for a thumb: short ranges that grow, and steps of one |
| `game/js/levels.js`, `levels/` | the 110 levels; `levels/tiers.js` holds the Hard and Extreme rules |
| `game/js/haul/` | The Long Haul: `road.js` lays the road, `c1.js` to `c6.js` are the chapters, `shop.js` and `journey.js` the prices and the rules for money, `run.js` the drive, `draw.js` and `screens.js` what you see |
| `game/js/custom.js`, `maker.js` | levels made by players, and the level creator |
| `game/js/sync.js`, `merge.js`, `qr.js` | keeping two devices alike: when to sync and what to ask, putting two saves together, the code to scan |
| `sync/` | the sync server, a Cloudflare Worker with a D1 database, and `local.mjs`, the same thing for your own computer |
| `game/js/app.js`, `ui.js`, `saves.js` | screens, storage, share links, builds |
| `game/solved/` | a recorded machine that beats each of the 330 level versions and each of the 36 stretches of The Long Haul |
| `solve/` | the scripts that designed those machines and picked the Hard and Extreme rules |
| `test/` | tests |

## Tests

    node test/core.mjs        # geometry and posing
    node test/push.mjs        # cylinder strength
    node test/layers.mjs      # same layer stops, other layers pass
    node test/magnet.mjs      # what magnets hold, and what they leave alone
    node test/custom.mjs      # player-made levels, including damaged and hostile ones
    node test/copies.mjs      # all 330 level versions as a starting point for own ones, beaten by the same machines
    node test/edits.mjs       # thousands of random edits in the level creator
    node test/sync.mjs        # the sync server, and thousands of random changes on three devices that must end up alike
    node test/haul.mjs        # The Long Haul: every stretch, every job, the money, and a careless shopper who must never get stuck
    node test/run.mjs         # replays all 330 recorded machines twice; each must win, repeat exactly and obey the rules

The scripts in `test/browser/` drive the real app and take an address, for example `node test/browser/play.mjs http://localhost:8000/`. They need `npm i puppeteer`; `offline.mjs` and `install.mjs` also need an https address.

## Your own sync server

The game talks to the address in `SERVER` at the top of `game/js/sync.js`. To run your own: create a D1 database, load `sync/schema.sql` into it, and deploy `sync/worker.js` with that database bound as `DB` and the address of your copy of the game (without a path) as the variable `HOME`. It fits into Cloudflare's free plan. On your own computer, `node sync/local.mjs 8787` does the same, and `http://localhost:8000/?sync=http://127.0.0.1:8787/` uses it.

## Changing a level

Edit it in `game/js/levels/`, and its machine in `solve/`. Then `node solve/run.mjs <id> --save` records the machine again, `node solve/pars.mjs` updates the star targets, and `node test/run.mjs <id>` checks all three versions of the level.

## Changing the Long Haul

Edit the chapter in `game/js/haul/`. Then, with `c` and `s` for the chapter and the stretch:

    mkdir -p /tmp/haul
    node solve/haul.mjs c s -w             # tries hundreds of carts on that stretch and lists the cheapest that get through
    node solve/haul-crate.mjs <job> s      # the same for a crate job
    node solve/haul-pack.mjs               # writes the examples and the job proofs, and says which `need` has to change
    node test/haul.mjs -v

A stretch moves everything behind it in its chapter, so run the later stretches again too. Machines for the stretches and jobs that no plain cart can do are in `solve/haul-proof.mjs`.

## License and credits

The game is under the [MIT license](LICENSE). The parts made by others keep their own:

Physics: [Box2D](https://box2d.org) through [box2d3-wasm](https://github.com/Birch-san/box2d3-wasm) (MIT, see `game/vendor`). Typeface: Barlow (SIL Open Font License, see `game/fonts`).

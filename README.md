# Skyroot: Last Relay

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/sunnerzon/skyroot-last-relay/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/sunnerzon/skyroot-last-relay/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

The wind over Skyroot has died. Cross an open river country on foot, by glider and by hover Skiff, carry three Sun Cores to three dark Relays, and wake the Seed at the broken Heart Ring. It runs in the browser, offline, with nothing to install.

![The traveller glides toward the broken Heart Ring; banners in teal and coral hang on it, and a steady and a quick wind cross the sky behind](screenshots/1-winds.jpg)

## Run it

```sh
node serve.ts
```

Then open the address it prints. Node 22 or later, no packages to install.

## Play

- **The first minute is a short flight.** Take a shard, rise on an updraft, hold Space to glide, surge once, then pick which Relay to make for: press 1, 2 or 3, tap its row, or mark it on the map.
- **Go anywhere.** The three Relays can be lit in any order, and nothing walls off the map.
- **Each core asks for something different.** Glide through one, race the Skiff through copper gates for another, and follow a wisp through Whisperwood for the third.
- **Ten sleeping wonders** stand off the roads, two in each region, for anyone who wanders over to wake them.
- **The wind comes back as you do.** Every lit Relay opens a current home and two wind roads to the next place: a steady one that takes the long way and steers for you, and a quick one that is shorter, bends between the hills and lets go of anyone who does not turn with it. Where two roads part, a card compares them: which way, about how many seconds, who steers, and how many rings there are to learn. Socks on the masts show which way they blow. Fly through every ring to learn a road and set a best time; learn all six and surging costs half.
- **Each region has a mark to steer by.** A tall mill with coral and gold sails stands over Copperwind, the violet Lantern Tree over Whisperwood, and arrows on the platform of the Heart Ring point to all three Relays, each in its own colour.
- **Kitewick** stands on the bluff before the first bridge. A paved lane leads through its gate to the vane and on to the chart keeper. Its Great Vane turns all six wind roads round, in the sky and on both maps at once, and names the roads you can now take; the kitemaker lends a broad or a swift wing, and the chart keeper marks the nearest sleeping wonder. It is all optional.
- **The Lake Run** is a Skiff race round the Tide Light, seven gates against the clock. Winning it once halves what a boost costs.
- Twelve Wind Shards widen how much wind you can spend.
- **The journey saves itself** in the browser, with a map that fills in where you have been and shows only the winds that are open, with arrows the way they blow. Older saves still load.

| Key | Does |
| --- | --- |
| W A S D | Move |
| Mouse | Look, wheel to zoom |
| Space | Jump, hold in the air to glide |
| Shift | Run, or spend wind to surge |
| E | Light a Relay, wake a wonder, use what Kitewick offers, ride the Skiff |
| S with A or D, at speed on the Skiff | Drift round a tight bend |
| R | Call the Skiff |
| 1 2 3 | Choose the first Relay, when asked |
| M | Map, with everything found so far; K goes to its legend |
| Esc | Pause |

Phones get touch controls, and the display fits windows down to 480 by 300. The gold diamond is always the goal: on the compass, both maps and in the world. Steady winds are teal, quick ones coral and dashed.

## Where things are

| Folder | Holds |
| --- | --- |
| `game/src/theme` | Every place, colour, route and word. Nothing outside it names a place |
| `game/src/terrain`, `water`, `sky`, `flora`, `landmarks` | The land and what stands on it |
| `game/src/player`, `vehicle`, `wind`, `physics` | How the traveller, Skiff and wind move |
| `game/src/quest` | Cores, Relays, shards, trials, Kitewick and the ending |
| `game/src/ui`, `map`, `audio`, `save` | What the player reads, hears and keeps |
| `tools` | Browser tests, source checks and screenshot capture |

```sh
node tools/runTests.mjs        # plays the game headless, start to finish
node tools/runTests.mjs roads display   # only some groups; two such runs may go side by side
node tools/captureShots.mjs    # plays a real journey, then takes screenshots/ anew from it; fails unless each scene is in the state shots.json expects
MAKEFUN_OUTPUT_DIR=out/entry node main.ts    # packs the contest entry
node tools/checkEntry.mjs      # packs it twice, compares, and matches the pictures with shots-record.json
```

The tests and screenshots need Playwright with Chromium.

## Credits

- Code: written for this contest by Claude, an AI agent.
- Design brief and painted art: made for this game by GPT, an AI agent. The images were generated with OpenAI image generation; terrain, models, sounds and music are made in code.
- [three.js](https://threejs.org) (MIT) is in `game/vendor`; the unchanged make.fun kit helper is in `vendor`.

MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>

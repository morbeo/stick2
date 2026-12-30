# Testing

[← docs index](README.md)

The engine tests run in Node with no dependencies. A headless Chrome test covers the UI.

## Running the tests

| Command | What it does |
|---|---|
| `npm test` | engine unit tests and the scenario / character regression snapshots, in Node (also writes the build info first) |
| `npm run test:update` | rewrites the snapshots after an intended change |
| `npm run test:browser` | loads the page in headless Chrome and goes through every mode, character and stance, checking for errors |
| `npm run test:server` | the relay server's tests (installs `server/` dependencies first); shared `boot`, `get`, `client`, `until` live in `server/test/helpers.js` |
| `npm run coverage:check` | unit tests that fail if line coverage of `src/` drops below 90%, or any file kept at 100% loses a line (CI runs this) |
| `npm run lint` | ESLint (`eslint.config.mjs`) over `src/`, `tools/`, `tests/` and `server/`; needs `npm install` first |
| `npm run lint:src` | fails if `src/` branches on being under test (`process.env.CI`, `isTest`…) |
| `npm run test:editor` | the character editor in headless Chrome: make, edit, add, undo / redo, revert, all kept across a page reload |
| `npm run test:netplay` | two headless browsers, peer to peer: lobby, synced match, spectator, forfeit |
| `npm run test:server-browser` | two browsers through the relay server (installs `server/` deps first) |
| `npm run test:all` | `npm test`, then the browser test |
| `npm run test:matrix` | every move of every character in the full move matrix (`MATRIX=full`), before a release |
| `npm run coverage` | the Node tests with V8 coverage of the engine |
| `npm run coverage:browser` | the browser test with Chrome's coverage of every file in `src/` |
| `npm run build-info` | writes `src/build.js` only |

## Snapshots and replays

- `tests/unit/snapshots/` holds the scenario and character regression snapshots. After an intended change, `npm run test:update` rewrites them.
- `tests/unit/fixtures/replays.json` holds recorded fights that must still play out identically. Any change to the simulation fails it.

After a change to the simulation:

1. Bump `ENGINE_VERSION` in core.js. Old replay files are then flagged as from another version.
2. Re-record with `npm run test:update`.

## Build info and the debug popup

![The debug popup](img/debug.png)

`npm test` also runs `tools/dev/build-info.js` (or `npm run build-info`). It writes `src/build.js`: git commit, branch, date and uncommitted changes. The file is ignored by git.

The build info is shown in the debug popup (the chart button in the menu bar), next to the engine version, frame rate and the focused fight's seed, frame, state hash and fighters. Its copy button copies all of it for bug reports.

## Coverage

`npm run coverage` runs the Node tests with V8 coverage of the engine and prints line / branch / function coverage per file.

- Covered: the engine in `src/` (core, rig, fighter, world, brain), loaded into a vm context by `tests/unit/load.js` under their real paths.
- The UI modules need the DOM, so the browser test covers them instead; the few that only draw or play sound run against stand-ins (a call-recording canvas, localStorage and WebAudio).
- `npm run coverage:check` (`tools/dev/coverage-check.js`, `--floor N` to try another) fails below 90% of lines overall, or if a file in its `FULL` list (brain, checks, core, events, objdiff, roster, shapes, stage, netmatch, netplay, tracker, sound, panelstate, rig, rig-pose, rig-chars, names, replay-movie, replay-panel, inputs, combos, keys, gamepad, embed-schema, embed-presets, clip, rig-draw, replay-timeline, breed, studio-diff and every `chars/*` character file) is not fully covered.
- Every `src/` file counts: one that no unit test loads fails the gate (counted as 0%) unless it is in `BROWSER` in `tools/dev/coverage-check.js`, the DOM-heavy panels left to the browser smoke test. A new module gets a unit test, or joins that list.
- The animate tab's panels and canvas (editor.js, keyedit.js) run headless in `tests/unit/editor-panels.test.js`: every control of the key panel is clicked and the editor, filmstrip and timeline draw on a call-recording canvas.
- A test that loads a src file into its own `vm` context must pass its absolute path as `filename` (`srcFile` in `tools/lib/engine.js`), or coverage does not see that file.
- Perf budget: `npm run perf:check` (`tools/dev/perf-budget.js`) plays an AI vs AI fight headless and fails when the best of 5 runs costs more than 1 ms of sim per frame (`--budget MS` or `PERF_BUDGET` to change it; drawing is not counted). CI runs it after coverage. `tools/dev/stress-test.js` is the ad-hoc tool for scaling with many fighters.
- Docs drift: `tests/unit/docs-drift.test.js` fails naming any command palette entry or MCP tool (app or server) that no page in `docs/` mentions.
- MCP tool coverage: the last test in `tests/unit/mcp.test.js` compares `tools/list` with every tool the tests called and fails naming any tool with no test (it prints `mcp: N/N tools called by tests`). A new MCP tool needs a test that calls it.
- The browser test passes only when its page reports `OK` (exit code 0). If Chrome hangs, the failure names the last check the page reached and prints Chrome's last log lines. It parses the page's check script first, and prints `FAIL` if that script is broken or the page never finishes. It ends with a ⌘K sweep: every safe palette command runs without throwing, every shortcut is in the palette, and the shipped keys don't clash.
- `CHROME=/path/to/chrome` picks the browser; run as root (CI, containers) the tests add `--no-sandbox` themselves.

`npm run coverage:browser` (`COVERAGE=1 node tests/browser/browser.js`) runs the browser test with Chrome's own coverage, over DevTools, and prints line and function coverage for every file in `src/`, lowest first.

- A line counts as run when any code on it ran, so long one-line functions look fully covered. The function column is the stricter one.
- Engine files show less here than under `npm run coverage`: the browser test only plays a few frames of each mode.

## The suites

| File | What it checks |
|---|---|
| `tests/unit/engine.test.js` | engine units: guard, throws, specials, juggles, weapons, rewind, replays of each feature |
| `tests/unit/scenarios.test.js` | every scripted scenario and every character pair, played out and compared with `tests/unit/snapshots/` |
| `tests/unit/replay.test.js` | the recorded fights in `tests/unit/fixtures/replays.json` replay frame-exact (checksums every 60 frames name the first frame that differs) |
| `tests/unit/roster.test.js` | the built-in characters: signature moves bound and playable, projectiles, stances |
| `tests/unit/stances.test.js` | stance bodies: compiled once (with weapons too), the switch swaps the body and keeps the move, an empty body fights the same, a fight with stance bodies replays in sync; requirements (health, where, once, cooldown, min / max time, exit on hit, own moves); an auto morph finishes in its frames, transition moves play |
| `tests/unit/render.test.js` | every scenario renders into a stub canvas with every overlay on, and drawing never changes the fight |
| `tests/unit/data.test.js` | data validation: settings defaults within their range / options, presets, power presets and scenario settings use real settings with fitting values, scenario characters exist; bones (unique, parents exist, limits); moves (heights, hits, striking bones, posed bones, durations, chains, throws and counters name real moves); every bound input and stance key |
| `tests/unit/boundary.test.js` | every timing window one frame inside its edge, on it and one past it (N-1, N, N+1) at a few sizes: parry (N frames before the blow), just guard, throw break and landing tech (N+1: the press on the edge frame counts; with lastFrame off, N), air recover (only once airRecover has passed), and the juggle pool (a hit costing 2 passes with 1, lands with 2 and 3) |
| `tests/unit/matrix.test.js` | the Tests view's move matrix (`src/engine/checks.js`) with what must hold in every cell: the move starts, nothing becomes NaN, both fighters return to neutral, nobody leaves the stage; against its own character also hit / block / whiff as expected; each move (the stick's library and every fighter's own) gets 2 cells, column and opponent picked by the seed |
| `tests/unit/fuzz.test.js` | 25 AI fights (10 s each) between random characters with 8 random settings each (any value the side panel allows): nothing throws, nothing becomes NaN, health stays within 0 … its maximum, nobody leaves the stage |
| `tests/unit/determinism.test.js` | the same seed plays the same AI fight frame for frame (also in a fresh engine); another seed plays another |
| `tests/browser/browser.js` | headless Chrome: every mode, character and stance, no errors |
| `tests/unit/scenario-builder.test.js` | the scenario builder panel (`src/engine/scenarios.js`) against the DOM stand-in: every fighter, prop, weapon, setting, select-screen and header control, the team, skill and limits popups, export / import, embed links and the showcase replay |
| `tests/unit/net-server-edge.test.js` | the relay-server client (`src/net/netserver.js`) on a scriptable WebSocket and a recording lobby: signed hello, bad JSON, every way a link ends, each host and guest message, host tools, promotion, quick-match errors, account requests and the HTTP helpers |
| `tests/unit/small-modules.test.js` | shapes, stages and props, looks, sounds and the tracker against stand-in canvas, storage and WebAudio |
| `tests/unit/editor-logic.test.js` | the animate tab's pure parts (key timing, IK, hip drag, frame layout, move groups, loop/layer authoring) and the key and move edits (add, split, move, delete, retime, multipliers, hit bones, copy, delete, binds, export), with `src/editor/editor.js` and `keyedit.js` loaded headless and a few UI helpers stubbed |
| `tests/unit/replay-timeline.test.js` | the replay editor's input edits, timeline window, jumps, and timeline drawing and mouse on a stand-in canvas |
| `tests/unit/replay-panel.test.js` | the replay editor's toolbar, side panel, event table, footage, movie, export and scene, built with `tests/unit/ui-stub.js` (a stand-in for the DOM toolkit): every control clicked, each area checked |
| `tests/browser/browser-coverage.js` | the browser test under Chrome's coverage (`npm run coverage:browser`) |

A data check lists every problem it finds, one line each (`stick.jab: punch chains into nothing, not a move`), so one run shows all of them.

## Seeds

The engine has no clock and no hidden randomness:

- Time comes in as each frame's `dt`.
- All chance (the AI, sparks, random weapons) comes from the world's seeded generator: `new World(scenario, settings, seed, chars)`.
- The snapshot, replay and unit tests use fixed seeds.

The randomized tests share one seed from `tests/unit/seed.js`, printed on every run (`# seed 1`):

| Command | Seed |
|---|---|
| `npm test` | 1, the same every run |
| `SEED=42 npm test` | 42: rerun a failure with the seed it names |
| `SEED=random npm test` | a fresh one each run (and each test file: `# seed 1460372106 for fuzz.test.js`), to explore; it is printed, so a failure can be replayed |
| `FUZZ=500 node --test tests/unit/fuzz.test.js` | 500 fuzz fights instead of 25 (seeds SEED … SEED + 499) |

## The move matrix

![The move test matrix](img/tests.png)

The same matrix as the [Tests view](modes.md#tests), run in Node.

| Run | Cells | Time |
|---|---|---|
| `npm test` | each move in 2 cells picked by the seed, about 340 | 5 s |
| `npm run test:matrix` (`MATRIX=full`) | every move of every character in all 28 columns against itself, about 36,000 | 8 minutes |

- `SEED=random npm test` tries other cells.
- Run the full matrix before a release.
- A failure lists each bad cell (`stick.jab vs sneeko, target guard back turned near: a position became NaN`) with the command that reruns it. The Tests view (animate tab) shows the same cell playing.

### What is checked

- **Against its own character:** a cell must also hit, be blocked or whiff as the Tests view expects. Its own setup (standing and facing at the move's range) must connect.
- **Against other characters:** only the invariants. Some moves still miss a target of another size there.

### Known misses

Known bugs, visible in the Tests view with against: all:

- grumbo's overhand misses almost everyone.
- Highs from grumbo, noodo and gloomo (backfist, hook, chainPunch, guardCancel, headbutt, palms) pass over the short gogili.
- hadoo's tatsu, jabbo's buffaloHead, zippa's birdKick, sarj's kneeBazooka and gogili's stomp miss one to three of the others.

## Fuzzing

Fuzz case *i* plays with seed `SEED + i` and is made from that seed alone (characters, scenario, settings). So one case replays by itself:

```
SEED=10 FUZZ=1 node --test tests/unit/fuzz.test.js
```

A failing case is shrunk before it is reported:

- Each setting is dropped while the fight still fails.
- It plays only up to the failing frame.

The report shows the seed, what broke and on which frame, the few settings that cause it, the replay command and the engine call that rebuilds the fight. This one comes from a fault planted to try the shrinker:

```
seed 10: frame 75, gogili: a position, speed or health became NaN
  settings: {"gravity":4000}
  replay: SEED=10 FUZZ=1 node --test tests/unit/fuzz.test.js
  or in the engine: new World(SCENARIOS['ai vs ai'], {"gravity":4000}, 10, [CHARS.gogili, CHARS.gloomo])
```

## CI

`.github/workflows/ci.yml` (**CI · tests**) runs on every PR and on master: `lint`, `lint:src`, `coverage:check`, `perf:check`, `test:server`, `test:browser`, `test:editor`, `test:netplay` and `test:server-browser`. The coverage floor (90%) and the files kept at 100% (`FULL`) live in `tools/dev/coverage-check.js`; raise the floor and add files as coverage grows, never lower it or drop one to get green.

## Pictures and rig fuzz

`tests/unit/pictures.test.js` pins how every roster character looks. Each one is drawn with `drawFigure`, the game's own draw call, into a recording context: in its rest pose and 40% of the way through each move. The drawing commands, rounded to 0.1 px, are hashed per pose into `tests/unit/snapshots/pictures.txt`. This is vector, not pixels, so it is the same on every machine. After an intended look change, run `UPDATE=1 npm test` and check which poses changed in the diff.

`tests/unit/rig-fuzz.test.js` makes random editor-style body edits (lengths, angles, limits, lag, level, reparenting, added and removed bones) on random characters. Each result must compile, keep a valid bone tree and fight with finite numbers. It runs 40 seeds by default; `FUZZ_RIG=500 npm test` runs more.

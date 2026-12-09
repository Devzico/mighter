# How Mighter is built

Part of [Mighter](../README.md).

The whole game is a web page inside an Android WebView. There is no game engine, no framework and
no third-party JavaScript: seven plain files, one canvas, and a one-file Android shell.

## The files

| File | Lines of work |
| --- | --- |
| [app/src/main/java/com/mighter/game/MainActivity.java](../app/src/main/java/com/mighter/game/MainActivity.java) | the Android shell: one full-screen WebView, landscape, screen kept awake, two calls back into Java |
| [app/src/main/assets/index.html](../app/src/main/assets/index.html) | the page: one canvas, the script tags in load order |
| [app/src/main/assets/css/style.css](../app/src/main/assets/css/style.css) | page reset, the canvas, the two web fonts |
| [app/src/main/assets/js/assets.js](../app/src/main/assets/js/assets.js) | the image manifest and the loader |
| [app/src/main/assets/js/levels.js](../app/src/main/assets/js/levels.js) | the stage builder, the 24 stages, the endless generator, the boss arena |
| [app/src/main/assets/js/engine.js](../app/src/main/assets/js/engine.js) | constants, the save file, the characters and their levels, physics, the player |
| [app/src/main/assets/js/world.js](../app/src/main/assets/js/world.js) | one frame of play: collisions, enemies, items, doors, the boss |
| [app/src/main/assets/js/render.js](../app/src/main/assets/js/render.js) | everything drawn: background layers, tiles, sprites, effects, the HUD |
| [app/src/main/assets/js/ui.js](../app/src/main/assets/js/ui.js) | screens: menu, world map, characters, pause, results, about, and the self-checks |
| [app/src/main/assets/js/audio.js](../app/src/main/assets/js/audio.js) | the six sound effects and the generated music |

Art is in [app/src/main/assets/img/](../app/src/main/assets/img/) (backgrounds, characters, enemies,
tiles), sound in [sfx/](../app/src/main/assets/sfx/), fonts in [fonts/](../app/src/main/assets/fonts/).

## The Android shell

`MainActivity` does five things: force landscape, keep the screen on, hide the system bars, create a
WebView with JavaScript and `localStorage` enabled, and load
`file:///android_asset/index.html`. It adds one JavaScript interface named `Android` with two methods:

- `Android.exit()` closes the app (the خروج button on the menu);
- `Android.openUrl(url)` opens an `http`/`https` link in the phone's browser (the YouTube and GitHub
  links on the عن اللعبة screen). Anything that is not http or https is refused.

The back button is passed into the page as `window.androidBack()`, so back steps out of a screen
instead of closing the app.

## The canvas

The game is drawn at a fixed 1280x720 and scaled to fill the screen, so one set of coordinates and
one set of speeds work on every phone. The tile grid is 64 pixels.

| Constant | Value | Meaning |
| --- | --- | --- |
| `VW`, `VH` | 1280, 720 | the virtual screen |
| `TILE` | 64 | one tile |
| `GRAV` | 2400 | gravity, pixels per second squared |
| `MAXFALL` | 1500 | terminal falling speed |
| `JUMPV` | 1010 | jump take-off speed (about 3.3 tiles up) |
| `MAXSPD` | 390 | top running speed (about 4.5 tiles across a jump) |

Those two numbers are the level design budget: a jump reaches about 3.3 tiles up and 4.5 across, so
platform chains step at most two rows and pits are at most three tiles wide.

Movement is sub-stepped: a body is moved in steps of at most 14 pixels, so nothing tunnels through a
tile at speed. Every collision is against the tile grid or an axis-aligned box; there is no physics
library.

## How the characters move

The sprites are stills from the art pack, and the movement is made in code, in `heroMotion()` in
[render.js](../app/src/main/assets/js/render.js). Nothing extra is loaded and nothing extra is drawn:

| State | What moves |
| --- | --- |
| standing | the body breathes: it stretches and squashes about 4% from the feet up, with a slow sway |
| running | the walk frame changes every 44 pixels of ground covered, so the feet never skate, plus a bounce, a lean into the run and a small side rock |
| in the air | stretched going up, squashed coming down, tilted by the horizontal speed |
| on a ladder | the climb frames, one every 34 pixels climbed |

The walk cycle is tied to distance travelled rather than to the clock: run slower and the steps slow
down with you. The aura and the crown are drawn on top of the same transform, so they follow the
character's movement instead of floating beside it.

The four portraits on the characters screen breathe too, each on its own beat, and the chosen one
moves a little more.

## Stages are code

A stage is a `LB` (level builder) object with a width in tiles and a theme, and a handful of calls:

```js
const l = new LB(178, 15, 'grass', 'trees', 'الحقول', 1);
l.startAt(3);
l.seg(0, 14, 0);          // ground from tile 0 to 14 at row 0
l.coinRow(6, 9, 10);      // a row of coins
l.enemy('slime', 12);
l.bricks(24, 27, 8); l.q(28, 28, 8);
l.ladder(112, 5, 10);
l.spring(147, 11);
l.gold(11, 5);            // one of the three gold coins
l.flagAt(170);
```

The builder has calls for ground, floating platforms, bricks, question boxes, coins, coin arcs,
gems, the three gold coins, hidden stars, enemies (slime, frog, spike, ladybug, mouse, fly, saw),
springs, ladders, water, lava, spikes, solid fill, checkpoints, pickups (speed, shield, double jump,
magnet, glove), decoration, the start and the flag. That is why a stage is about twenty lines, and why
the same builder can generate stages as well as write them.

The 24 story stages are written out in
[levels.js](../app/src/main/assets/js/levels.js) and six extra ones are spliced in between them, one
per world, so the difficulty climbs in every world rather than only at the end. The queen's arena is
built separately by `buildBossArena()`.

## Endless mode

`buildEndless(seed)` assembles a stage from a seeded random sequence: a run of ground segments, gaps,
platforms, enemies and coins, themed from the seed. Every generated stage is then checked by the same
reachability test the story stages are checked with, and a stage that fails is regenerated. That is
why endless stages are always finishable.

## The save file

Progress is one JSON object in `localStorage` under the key `mighter_v1`:

| Field | Holds |
| --- | --- |
| `unlocked` | how many stages are open |
| `coins` | the coin purse, spent on characters |
| `owned` | which characters are bought |
| `char` | the character you are playing |
| `charXp` | experience per character, which is its level |
| `stars` | per stage, how many gold coins you found |
| `gold` | per stage, which gold coins |
| `times` | per stage, your best time |
| `best` | the endless-mode record |
| `muted` | sound off |

Characters level up from play: a coin, a gem, a stomp, a gold coin and a finished stage all feed the
character you are playing. Five levels each (`XP_STEPS = [0, 90, 240, 470, 800]`), and each character
grows differently: السريع gains speed, النطاط gains jump, الدرع gains shield time, المغامر a bit of
both. From level three the character carries an aura, at level five a gold crown.

## Sound

The six effects are wav files in [sfx/](../app/src/main/assets/sfx/). The music is generated at
runtime with WebAudio: a small chiptune scheduler with one loop per world, so the game ships no music
files and the loop never runs out.

## Self-checks

The game can test itself. Open `index.html` with one of these query parameters and the page prints a
single `RESULT` line instead of starting a game:

| Parameter | Checks |
| --- | --- |
| `?gapcheck=1` | every gap in every stage can be jumped, using the real jump arc |
| `?laddercheck=1` | every ladder is reachable and leads somewhere |
| `?goldcheck=1` | all three gold coins exist in every stage and are reachable |
| `?featurecheck=1` | springs, doors, keys, ice, crumble, movers, cannons, saws |
| `?charcheck=1` | the four characters, their perks and their prices |
| `?progcheck=1` | experience, levels, the level cap |
| `?treasurecheck=1` | treasure rooms |
| `?ghostcheck=1` | the ghost |
| `?glovecheck=1` | the glove: pick up and throw |
| `?endlesscheck=1` | endless generation and its reachability gate |
| `?bosscheck=1` | the queen: phases, the hurt window, carry-over health |

Other parameters used while working on it: `?level=N` (start on a stage), `?screen=levels|chars|complete|credits`,
`?xp=N` (character experience), `?bot=1` (let the game play itself), `?quiet=1` (no music), `?demo=1`,
`?cmp=N`, `?map=N&seg=`, `?room=1`, `?doors=1`, `?ghost=1`, `?glove=1`, `?endless=N`, `?boss=1`.

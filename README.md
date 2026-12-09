# Mighter

لعبة منصات للاندرويد، من تصميم وتطوير زيكو.

Mighter is a side-scrolling platformer for Android. You run, jump, stomp enemies, collect coins,
hunt the three hidden gold coins in every stage, and end up in front of the queen. The whole game
is in Arabic and it has no emoji anywhere.

**Zico** · [github.com/Devzico](https://github.com/Devzico) · [youtube.com/@iam-zico](https://www.youtube.com/@iam-zico)

![Mighter](docs/images/title.png)

## The game

| | |
| --- | --- |
| Stages | 24 in six worlds, then the queen's arena |
| Characters | 4, each with its own perk and five levels of growth |
| Modes | story, endless (procedural), treasure rooms |
| Language | Arabic, right to left, no emoji |
| Platform | Android 7 and up, one APK, works offline |

### A look at it

![a stage being played](docs/images/stage.gif)

| | |
| --- | --- |
| ![the hero](docs/images/hero.gif) | ![the characters screen](docs/images/characters.gif) |
| standing and breathing, then running and jumping | the four characters, each breathing on its own beat |
| ![the world map](docs/images/map.png) | |
| the world map, 24 stops | |

### The 24 stages

| 1 الحقول | 2 الغابة | 3 الكهف | 4 الضفاف |
| 5 الصحراء | 6 الثلج | 7 السماء | 8 الرمال المتحركة |
| 9 المستنقع | 10 البركان | 11 الجزيرة | 12 المستنقع العميق |
| 13 القلعة | 14 الغابة الليلية | 15 المضيق | 16 سطح القلعة |
| 17 الجبل | 18 السماء العالية | 19 الأنفاق | 20 القمة |
| 21 القمم الثلجية | 22 الواحة | 23 القلعة الأخيرة | 24 باب الملكة |

Each stage hides three gold coins; collect all three and the stage is starred. Some stages carry a
key and a locked door, some have springs, crumbling planks, ice, moving platforms, cannons, saws and
treasure rooms, and the last door opens the queen's arena: she hovers, telegraphs a dive, and the
only moment she can be hurt is while she is stuck on the ground. Her health carries over between
your lives.

Endless mode builds a new stage from a seed every time and throws away any stage whose pits cannot
be crossed.

### The four characters

| Character | Perk | What a level adds |
| --- | --- | --- |
| المغامر | balanced | speed and jump |
| السريع | higher top speed | speed |
| النطاط | higher jump | jump |
| الدرع | starts shielded | shield time |

Each one is alive on screen: it breathes while it stands, bounces on every step of the run, leans
into it, stretches going up and squashes coming down. No extra art: the movement is a few multiplies
on the sprite the game already draws, so it costs nothing on a phone.

Every coin, gem, stomped enemy, gold coin and finished stage feeds the character you are playing.
Five levels each; from level three the character carries a visible aura, at level five a gold crown.
Level and progress show on the character screen and in the HUD.

## How it was made

- **The Android side is one file.** [MainActivity.java](app/src/main/java/com/mighter/game/MainActivity.java)
  is a full-screen WebView that loads the game from the APK's own assets, plus two calls the game can
  make back into Java: `exit()` and `openUrl(url)` (that is how the YouTube and GitHub links on the
  عن اللعبة screen open in the phone's browser). There is no Java game code and no Gradle.
- **The game is plain HTML and JavaScript on a canvas.** 1280x720 scaled to the screen, seven files,
  no framework, no engine, no libraries: [engine](app/src/main/assets/js/engine.js) (physics, the save
  file, the characters), [levels](app/src/main/assets/js/levels.js) (the stage builder and the endless
  generator), [world](app/src/main/assets/js/world.js) (one frame of play: collisions, enemies, items,
  doors, the boss), [render](app/src/main/assets/js/render.js) (everything you see),
  [ui](app/src/main/assets/js/ui.js) (screens, world map, and the self-checks),
  [audio](app/src/main/assets/js/audio.js), [assets](app/src/main/assets/js/assets.js).
- **Stages are code, not data files.** A small builder draws a stage on a grid: ground segments,
  platforms, bricks, ladders, water, lava, spikes, springs, coins, enemies. That is why a stage is
  twenty lines and why the same builder can generate endless stages.
- **The music is generated, the effects are files.** Six chiptune loops are synthesised with WebAudio,
  one per world. The six sound effects are CC0 wav files (see [credits](docs/CREDITS.md)).
- **The APK is built by one script.** [build.sh](build.sh) runs aapt2, javac, d8, zipalign and
  apksigner in that order, with no Gradle and no Android Studio.
- **Every build was checked by probes before it shipped.** The game can test itself in a browser:
  reachability of every pit, ladders, gold coins, doors, the boss, endless generation, character
  levels. They are listed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#self-checks).

## Build it

You need JDK 17 and the Android SDK (build-tools 34.0.0, platform 34):

```bash
./build.sh 19 3.1        # versionCode, versionName
```

The APK lands at `build/mighter.apk`. The versionCode has to be higher than the one installed on the
phone. Full details, including the signing key and how to install over an existing copy, are in
[docs/BUILD.md](docs/BUILD.md).

## Documents

| Document | What is in it |
| --- | --- |
| [docs/BUILD.md](docs/BUILD.md) | requirements, what each build step does, signing, installing, troubleshooting |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | the file map, the game loop, the level builder, the save file, the self-checks |
| [docs/CONTROLS.md](docs/CONTROLS.md) | touch controls and keyboard |
| [docs/CREDITS.md](docs/CREDITS.md) | who made what, the art and sound licences |
| [CHANGELOG.md](CHANGELOG.md) | what changed in each version |
| [keys/README.md](keys/README.md) | the signing key |

## Credits

Art: Kenney, *New Platformer Pack*, CC0. Sound effects: Kenney, CC0. Fonts: Cairo and Almarai,
Google Fonts, SIL Open Font License. Everything else, the code and the design, is Zico's.
The details and links are in [docs/CREDITS.md](docs/CREDITS.md).

## The signing key

`keys/mighter.keystore` is the key this app is signed with. Android only installs an update over an
installed app when it is signed with the same key, so keep this file and back it up: without it a new
build cannot install over the copy on the phone, and the app would have to be uninstalled first, with
the saved progress. It is deliberately ignored by `.gitignore`, so it does not go up to GitHub with
the rest. See [keys/README.md](keys/README.md).

## License

Copyright (c) 2026 Zico. All rights reserved.

Mighter is released under [Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International](https://creativecommons.org/licenses/by-nc-nd/4.0/) (CC BY-NC-ND 4.0). See [LICENSE](LICENSE) for the full text.

In plain terms:

- **No commercial use.** You may not use this game, its code, or its art in anything commercial, including paid products, in-app advertising, or a service you charge for.
- **No derivatives.** You may not modify, remix, transform, or build on this work, including making a modified version for commercial purposes.
- **Share as is.** You may share the original, unmodified game with credit to Zico and a link back to this repository.
- **No extra restrictions.** You may not apply legal terms that stop others from doing anything the license allows.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Arrowmancer is a typing-style arrow-key game in plain JavaScript and three.js, played from Game Vibes on Omarchy. `README.md` has the file map, the recipes for common changes (balance, a new foe, a new spell) and the conventions; read it before a first change, and keep it and the in-game help table in `index.html` true when controls or rules change.

## Running and checking

There is no build, package manager or linter. The game loads `../three.min.js` (three.js 0.180, global `THREE`) from the folder *above* the repo, where Game Vibes keeps it, and falls back to the copy in the repo, which is there for the website. `test/run.sh` needs the one above, or `$THREE`.

```bash
omarchy-games-vibes-launch arrowmancer      # open it in Game Vibes
test/run.sh                                 # syntax check, then the checks in test/checks.js, in the real game (5 s)
test/run.sh bots                            # how far simulated players get, for tuning PACE
git config core.hooksPath .githooks         # once per clone: run test/run.sh on what is pushed, before each push

# Play it headless: presses keys, takes a screenshot, reports console errors (exits 1 if there are any)
omarchy agent look page "$PWD/index.html#seed=1" --keys "Space +4000 ArrowUp ArrowRight ArrowRight" --after 1000 --out /tmp/shot.png
omarchy agent look page "$PWD/index.html#seed=1" --keys "Space" --theme catppuccin-latte   # a light theme
```

In `--keys`, `+600` waits 600 ms and `ArrowLeft:800` holds a key. Look at the screenshot as well as the errors, and check visual changes in both a dark and a light theme.

Keep the checks alive:

- Run `test/run.sh` after any change in `src/game/` or `src/frame/`. It says whether the rules hold, not whether the game looks right, so take the screenshots too.
- With every bug fix, add a check to `test/checks.js` that fails without it. Don't loosen one to make it pass unless the rule itself has changed.
- After changing `PACE`, or what the player is forgiven, compare `test/run.sh bots` before and after.

`audit/` holds a state machine audit of December 2026. Its report is a dated record: don't update it. Its TLA+ models (`audit/tla/`) are written by hand and **don't read the code**, so they can go stale without failing. When changing how typing is aimed and forgiven, the screens, or the order of waves and relic offers, change `TypingFocus`, `Screens` or `WaveFlow` to match and check it (`npx everystate -config TypingFocus_fixed.cfg TypingFocus.tla`; the configs without `_fixed` show the old bugs, and most are meant to fail). Audit again only after something big, such as a new mode.

`look page` and `test/run.sh` need `google-chrome-stable` or `chromium` on `PATH`. Any Chromium-based browser works under that name, such as Helium: `ln -s /usr/bin/helium-browser ~/.local/bin/chromium`.

## Architecture

**Globals and load order.** Every file is a classic script sharing one global scope, and the `<script>` order in `index.html` is the dependency graph. Code that runs while a file loads may use only what is above it (`Spells` destructures `Particles`; `Wizard` reads `Sprites.kinds`); code inside functions may use anything, which is how `Enemies`, `Combat`, `Spells` and `Hud` refer to each other.

**Frame and game.** `src/frame/loop.js` drives the `Arrowmancer` object from `src/game/game.js` through `build`, `resized`, `reset`, `update(dt)`, `themeChanged` and `draw(dt)`. `game.js` passes each call on to the systems in a deliberate order; a new system must be added to the lists there as well as to `index.html`. `src/frame/` stays free of Arrowmancer specifics; what it needs to know about the game is in `src/settings.js`.

**Rules and animation.** `update` runs at a fixed 120 steps a second, only while `Round.playing`. `draw` runs every screen frame, on every screen (`game.js` skips it while paused), so it must cope with there being no round. A foe has both `x` (the rules) and `shownX` (eased in `draw`). Calling `random()` from `draw`, or an extra time in `update`, changes what `#seed=1` replays.

**A cast, end to end.** `Casting` queues keydowns in `run.typed` itself, rather than through `Input`, so fast typing keeps its order; this makes `KEY_DIR` in `config.js` the rune mapping, separate from `ACTIONS` in `frame/input.js`. Each queued key is checked against `Runes.needed(Enemies.nearest())`. Finishing the sequence calls `Spells.cast`, which marks the foe `doomed`: it stops moving and can't be targeted or splashed while the bolt flies, so typing moves on to the next foe. On landing, `Combat.hit` is applied to the target and then the spell's `land()` handles the other foes through `Combat.splash` and `Combat.scorch`. The spell is chosen by `target.live`, the runes left after scorching, not by the original length.

**Relics.** `Waves` pauses for `Relics.offer` after every `RELIC_EVERY`th wave. While `Relics.offering`, `Casting` sends runes to the cards instead of the foes, and Space does nothing. A relic only changes `run.perks` (a fresh copy of `BASE_PERKS` each run), so rules a relic can affect must read their numbers from there. The daily challenge's twist (`run.twist`, from `TWISTS`) changes the same perks; `#day=20260131` plays another day's.

**Seeds.** Each run has a `run.seed`, which is the date in a daily challenge. `Waves` calls `reseed` before composing each wave and each relic offer, so those don't depend on how the player has fared. Runes given out mid-wave still do.

**Protecting the player's typing.** Several rules exist so that effects never cause an unfair fizzle, and new effects should respect them: `scorch` burns runes from the *end* of a sequence and never the last live one; `followAim` in `casting.js` sets `run.forgive` whenever the foe the next rune goes to, or its sequence, changes for any reason but the player's own typing (a foe cutting in, coming back from a hit, splashed, or reaching the wizard), so effects needn't do it themselves unless they reset a foe's `progress`, as `repelHorde` does; `press` does too when it finishes a foe whose runes were just burnt; `Relics` ignores keys for a moment after an offer opens, and a wrong rune there never fizzles.

**Music.** `Music.draw` (`game/music.js`) runs every screen frame, before `game.js` skips the rest while paused, and hands the browser the notes of the next 0.15 s on the audio clock. The songs are text in `game/songs.js`: the theme plays in full on every screen outside a run, and in a run the song follows `run.wave` and its layers `run.combo`. It only reads the run, so it can't affect the rules or the seed. `Sound.music` (`frame/audio.js`) is the node it plays into, and is null while muted, switched off or until the browser allows sound: usually the first key press, or at once after a click on a page before. Sound effects don't go through it.

**Colour and textures.** `PALETTE` (the desktop theme) is updated in place. `Colors` mixes the single-character sprite colours from it, and `Sprites` creates every textured material once, with its `paint()` function, so a theme change repaints them without rebuilding meshes. Anything that copies a colour elsewhere has to be refreshed in `themeChanged`, as `Hud` does. Relic icons are the exception: they use the fixed `RELIC_COLORS`, on purpose.

**Drawing.** The world is flat, at `PX` (10) render pixels per unit. Meshes don't use depth: create them with `addMesh` and a `LAYER` (`art/sprites.js`), and put positions through `snap()` to keep them on the pixel grid.

## The website

GitHub Pages serves `master` at https://braedenkilburn.github.io/omarchy-arrowmancer-game/, so **pushing to `master` publishes the game**. `ON_WEBSITE` (`frame/platform.js`) is true there: colours follow the browser's light or dark preference, and nothing offers to go back to Game Vibes. To see it locally, run `python3 -m http.server` in the repo and open `http://localhost:8000/`. `test/run.sh` plays from `file://`, where `ON_WEBSITE` is false, so try this too after changing `frame/` or the palettes.

## Constraints

- `NAME` in `src/settings.js` namespaces saved data; changing it loses players' best scores.
- The `omarchy-make-game` skill assumes a game in a single HTML file. This one is deliberately split up, so use the skill's advice on feel and checking, but don't merge the files or copy its template over them.
- `.backup/` (gitignored) holds the old single-file version. It isn't the source; don't edit it.

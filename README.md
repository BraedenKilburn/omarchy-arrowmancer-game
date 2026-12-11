<div align="center">

<img src="icon.svg" width="112" alt="">

# Arrowmancer

**The horde is at the gates. Your spellbook is four arrow keys.**

Goblins, skeletons, orcs and dragons march on your tower, each carrying a line of runes.<br>
Press them in order, fast, and blast each foe to pixels.

### [▶ Play it in your browser](https://braedenkilburn.github.io/omarchy-arrowmancer-game/)

<img src="media/battle.gif" width="920" alt="The wizard casts an Arcane Comet and a firebolt, clears the field with an Arcane Nova, then lands an Empowered Meteor Shower">

</div>

## Longer runes, bigger spells

| Runes | Spell | What it does | Empowered |
| :---: | --- | --- | --- |
| 2 | **Spark** | One clean hit | **Spark Burst** arcs to a second foe |
| 3 | **Firebolt** | Burns a rune off foes close by | **Inferno** hits everyone near the blast |
| 4 | **Frost Lance** | Slows the target and those behind it | **Blizzard** slows the whole field |
| 5 | **Lightning** | Chains to the two nearest foes, burning a rune off each | **Storm** strikes every foe on screen |
| 6+ | **Arcane Comet** | Burns two runes off everything around it | **Meteor Shower** hits every foe on screen |

Every **10th cast in a row** is Empowered, and your combo multiplies your score up to 4×. One wrong rune
and it all fizzles.

The music keeps count too: drums join at a combo of 5, then an arpeggio at 10, a snare at 20 and the melody at
30. Lose your combo and they all drop out. Dragons bring a song of their own, and the waves after one a new march.

## Choose your relics

<div align="center">
<img src="media/relics.gif" width="920" alt="The last foe of a wave falls and three relic cards appear; typing the Ember Ring's runes adds it to the shelf under the score">
</div>

After every second wave, three relics appear, each with its own runes. Type the one you want and it's yours
for the rest of the run: Lightning that chains further, Empowered casts that come sooner, a ward against your
first mistake each wave. They sit under your score, and jump when they do something. You'll need them, because from wave 9 the horde comes ever faster.

## Every fifth wave, a dragon

<div align="center">
<img src="media/dragon.gif" width="920" alt="A dragon flies in, takes three lightning strikes and bursts apart">
</div>

It hovers out of reach, spits fireballs, and takes several spells to bring down. On the way there:

- **Bats** swoop in fast with short sequences.
- **Orcs** wear armour that flies off piece by piece.
- **Shamans** carry **cursed runes**: jagged red tiles that mean *press the opposite way*.
- **Arcane Nova** charges as you cast. Save it for when the screen fills up.

## A new challenge every day

<div align="center">
<img src="media/challenge.png" width="920" alt="The Today's Challenge screen, with the day's rule: Glass Tower">
</div>

Press **T** for today's challenge: a run with one special rule, where everyone gets the same foes in the same
order until midnight. It keeps its own best score for the day. The rules take turns:

- **Cursed Day**: nearly half of all runes are cursed, and foes carrying one score double.
- **Glass Tower**: a single heart, but every 5th cast is Empowered.
- **Bat Swarm**: mostly bats, short and fast.
- **No Nova**: Space won't save you, but you start by choosing two relics.

After every run you'll see your accuracy, your runes a second, and who got you.

## It wears your desktop's theme

Every colour but the relics' is mixed from your Omarchy theme, so night falls in a dark one and the sun comes out in a
light one. In Game Vibes Studio it even repaints mid-battle when you switch.

| | |
| --- | --- |
| ![The title screen at night, in a dark theme](media/title.png) | ![A firebolt in flight by day with the Nova ready, in a light theme](media/daylight.png) |

## Play

**In your browser:** [braedenkilburn.github.io/omarchy-arrowmancer-game](https://braedenkilburn.github.io/omarchy-arrowmancer-game/).
There's nothing to install, but you need a keyboard. It follows your browser's light or dark preference.

**On [Omarchy](https://omarchy.org)**, install it into **Game Vibes**, where it wears your desktop's theme:

```bash
omarchy games vibes install https://github.com/BraedenKilburn/omarchy-arrowmancer-game
```

After that, it's in Game Vibes in the app launcher. Best scores are kept separately in each place.

| Key | |
| --- | --- |
| **Arrows** or **WASD** | Cast runes |
| **Space** | Start, and fire the Nova when its bar is full |
| **T** | Today's challenge, from the title or end screen |
| **Esc** or **P** | Pause |
| **M** | All sound on or off |
| **N** | Music on or off |
| **?** | Help, from the title or pause screen |

## Under the hood

Plain JavaScript and three.js, with no build step: edit a file and reload. There are no image or sound files
in the game either. Every sprite is drawn from text in the source, and every sound is synthesized as you play,
the music included.

### Where things are

| Path | What's there |
| --- | --- |
| `index.html` | The screens and HUD markup, and the list of scripts in load order |
| `styles.css` | How the HTML looks |
| `src/settings.js` | Name, how the best score counts, fallback colours |
| `src/frame/` | What any game needs: page and storage, theme, renderer, sound, input, screens, the loop. Knows nothing about Arrowmancer |
| `src/art/` | Pixel art as text, the colours it uses, and the textures and materials made from them |
| `src/game/` | Arrowmancer itself |
| `src/main.js` | Starts it |
| `test/` | Checks that play the real game, and simulated players for tuning |
| `audit/` | A state machine audit of December 2026, with its TLA+ models |
| `media/` | Pictures for this page; the game doesn't use them |
| `three.min.js` | Game Vibes' copy of three.js 0.180, for the website. In Game Vibes the game uses the one in the folder above |

In `src/game/`, `config.js` holds the numbers, `game.js` runs the systems in order, and each other file
is one system: `waves` `relics` `enemies` `runes` `casting` `spells` `combat` for the rules, and `hud` `rune-bar`
`wizard` `scenery` `debris` `particles` `view` for what you see, and `music`
for what you hear, playing the `songs`. `run.js` is the state they share.

### Common changes

- **Balance**: `game/config.js`. `PACE` is how hard each wave comes. `test/run.sh bots` shows how far simulated
  players get.
- **A new foe**: its frames in `ART` (`art/pixel-art.js`), then an entry in `ENEMIES` and `HORDE`
  (`game/config.js`). Only unusual movement needs code, in `game/enemies.js`.
- **A new spell**: an entry in `BOOK` (`game/spells.js`).
- **A new relic**: an entry in `RELICS` (`game/config.js`) and an icon in `RELIC_ART`
  (`art/pixel-art.js`); call `Relics.used(id)` where it makes a difference. If it changes a new number, add that to
  `BASE_PERKS` and read it from `run.perks` where it matters.
- **A new daily twist**: an entry in `TWISTS` (`game/config.js`). Open the game with `#day=20260131` to play
  another day's challenge; its best score isn't saved.
- **The music**: the songs are written as text in `game/songs.js`: chords, melody and drums. `game/music.js` plays
  them; its `LAYERS` says which combo each layer joins at, and `songOfWave` which song goes with which wave. Keep
  melodies to the notes of `NOTES` (`game/config.js`), which the player's runes play over them.
- **A new file**: add its `<script>` to `index.html`, below what it uses.

### Checks

`test/run.sh` plays the game's own files in headless Chromium and checks its rules, in about five seconds. It
needs node 22, Chromium or Chrome, and `three.min.js` in the folder above the repo. To have it run before every
push, once per clone:

```bash
git config core.hooksPath .githooks
```

Add a check to `test/checks.js` with each bug fix.

### The website

GitHub Pages serves `master` as it is, so a push updates the website a minute or so later.

### Conventions

- Scripts are plain, not ES modules: Game Vibes can open the game from `file://`, where `import` fails.
  Each file exposes one or a few globals and keeps the rest private in a closure.
- `update(dt)` holds every rule and uses `random()`, so `#seed=1` replays a round. `draw(dt)` only
  animates, and effects use `Math.random()`.
- Every colour comes from `PALETTE`, so the game follows the desktop's theme, even mid-round. Relic icons
  are the one exception: `RELIC_COLORS` (`art/pixel-art.js`) stays the same in every theme.
- The player can always get back to Game Vibes: Esc pauses or leaves, Q leaves from the pause screen.
  On the website there's nowhere to go back to, so neither leaves (`ON_WEBSITE` in `frame/platform.js`).

## License

[MIT](LICENSE). The frame in `src/frame/` grew out of Omarchy's game template, also MIT: see
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

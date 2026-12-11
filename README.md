# Arrowmancer

Press each foe's arrow runes in order to blast it with a spell. Open it from Game Vibes, or
`omarchy-games-vibes-launch arrowmancer`. There is no build step: edit a file and reload.

## Where things are

| Path | What's there |
| --- | --- |
| `index.html` | The screens and HUD markup, and the list of scripts in load order |
| `styles.css` | How the HTML looks |
| `src/settings.js` | Name, how the best score counts, fallback colours |
| `src/frame/` | What any game needs: page and storage, theme, renderer, sound, input, screens, the loop. Knows nothing about Arrowmancer |
| `src/art/` | Pixel art as text, the colours it uses, and the textures and materials made from them |
| `src/game/` | Arrowmancer itself |
| `src/main.js` | Starts it |

In `src/game/`, `config.js` holds the numbers, `game.js` runs the systems in order, and each other file
is one system: `waves` `enemies` `runes` `casting` `spells` `combat` for the rules, and `hud` `rune-bar`
`wizard` `scenery` `debris` `particles` `view` for what you see. `run.js` is the state they share.

## Common changes

- **Balance**: `game/config.js`.
- **A new foe**: its frames in `ART` (`art/pixel-art.js`), then an entry in `ENEMIES` and `HORDE`
  (`game/config.js`). Only unusual movement needs code, in `game/enemies.js`.
- **A new spell**: an entry in `BOOK` (`game/spells.js`).
- **A new file**: add its `<script>` to `index.html`, below what it uses.

## Conventions

- Scripts are plain, not ES modules: Game Vibes can open the game from `file://`, where `import` fails.
  Each file exposes one or a few globals and keeps the rest private in a closure.
- `update(dt)` holds every rule and uses `random()`, so `#seed=1` replays a round. `draw(dt)` only
  animates, and effects use `Math.random()`.
- Every colour comes from `PALETTE`, so the game follows the desktop's theme, even mid-round.
- The player can always get back to Game Vibes: Esc pauses or leaves, Q leaves from the pause screen.

# State machine audit: Arrowmancer

2026-12-10, commit `36559f3`, standard depth.

> **Status: all 11 findings were fixed** the same week, before waves were made harder. This is a dated record, not
> a live document: `test/checks.js` is what guards the fixes now. The findings below describe the code as audited, and
> their line numbers are from that commit. See [Fixes](#fixes) for what changed and how it was checked.

## TL;DR

Eight implicit state machines, 11 confirmed findings: **1 high, 4 medium, 6 low**. No critical ones: nothing crashes, gets stuck, or loses a round in progress.

Fix these first:

1. **The game moves your typing to another foe mid-sequence, then fizzles you for it** (F1). A simulated player who never mistypes had a half-typed foe taken away 7 to 14 times in ten waves.
2. **The protection after losing a heart does nothing** (F2). It clears a key queue that is always empty by then.
3. **Quick Sigil can push your next Empowered cast further away** (F3): at combo 9, from the very next cast to 7 casts off.

F1, F2, F4 and F5 share one cause. "The foe I'm typing at" isn't stored anywhere; every key is checked against whichever foe is nearest at that moment.

## Inventory

"Representable" counts combinations the variables allow; "intended" counts the ones that mean something.

| # | Machine | Location | State | Representable / intended | Risk | Modelled |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | Typing focus | `casting.js:26`, `enemies.js:77`, `combat.js:45,60` | `nearest()`, `Enemies.target`, `e.progress`, `run.stun`, `run.forgive`, `run.typed` | 32 flag combinations / 5 (idle, typing, stunned, forgiven, focus moved) | High | `TypingFocus` |
| M2 | Foe's life | `enemies.js:7`, `combat.js:14`, `spells.js:125` | `doomed`, `hp`, `progress`, `live`, in `list` or not | 16 / 4 (marching, doomed, hit again, gone) | Medium | In `TypingFocus` |
| M3 | Screens | `loop.js:37`, `round.js:42` | `Round.state`, `helpFrom`, `dailyFrom` | 98 / 13 | Medium | `Screens` |
| M4 | Waves and relic offers | `waves.js:77`, `relics.js:112` | `announced`, `pause`, `queue`, `gifts`, `gift`, `cards`, `done` | 64 flag combinations / 5 (gift, pause, spawning, fighting, choosing) | Medium | `WaveFlow` |
| M5 | Combo and Empowered | `run.js:36`, `config.js:60` | `combo`, `perks.empowerEvery` | Derived as `combo % empowerEvery` | Medium | No, enumerated |
| M6 | Nova | `casting.js:44` | `run.mana`, `novaAnnounced`, `perks.nova` | 8 / 4 | Low | No |
| M7 | Best scores | `round.js:7`, `run.js:5` | Memory against `localStorage` | Can disagree | Low | No |
| M8 | Relic card choice | `relics.js:126` | `chosen`, `progress`, `settle` | Small, all reachable ones are intended | Low | No |

## Findings

All are confirmed. F1 to F10 were reproduced in the real game files by scripted keys, now the checks in `test/`, apart from the parts of F10 marked as traced. F11 was traced by reading.

### F1. The game moves your typing to another foe, then fizzles you for it (high)

**Evidence:** `casting.js:27` asks for `Enemies.nearest()` on every key, and `enemies.js:77-81` recomputes it from positions. `combat.js:14-25` sets no `run.forgive` when a bolt's own target survives.

**Scenarios,** each ending in `FIZZLE!`, combo to 0 and 8 Nova lost, with every key right for the foe being typed:

- **Knocked back.** Cast at an orc with armour left. While the bolt flies, type two of the next goblin's runes. The bolt lands, the orc is shoved back but is still nearer, and your third rune is checked against the orc's new runes.
- **Overtaken.** A bat passes the goblin you are halfway through.
- **Fireball.** You are two runes into a dragon, and it spits a fireball that appears 2 units in front of it (`enemies.js:30`).

**How often:** nine bot runs of waves 1 to 10, at three reaction speeds. Focus left a living, half-typed foe 88 times: 71 overtaken, 13 knocked back, 4 fireballs. That is 7 to 14 a run. The bot takes no relics and can't die, so treat this as an estimate.

**Why:** "which foe is being typed" is an implicit state. `forgive` patches some ways it changes (splash, Nova, Ward Stone) but not these.

**Fix:** remember what the last key was checked against, as the foe plus its sequence. If that changes for any reason other than the player's own key, set `run.forgive`. This keeps the "nearest foe" rule that the title screen teaches. Locking on to a foe once it's started is the alternative, but then you couldn't turn to a bat about to hit you without fizzling first.

### F2. Keys typed as you lose a heart are not dropped (medium)

**Evidence:** `combat.js:43-46` says those keys "are dropped instead of fizzling on the next one", by `run.typed.length = 0`. But `game.js` runs `Casting.update` before `Enemies.update`, and `casting.js:72` always drains the queue. No keydown can arrive in the middle of a step. In the test, 4 hurts dropped 0 keys.

**Scenario:** a goblin reaches you mid-sequence. Your next key, 50 ms later, is checked against the next foe and fizzles: 8 Nova and a 0.3 s stun, or your Ward Stone is used up, just after losing a heart.

**Fix:** set `run.forgive = 0.5` in `repelHorde`, and delete the dead clear. The same paragraph in `CLAUDE.md` ("`repelHorde` clears queued keys") needs correcting too.

### F3. Quick Sigil can delay your next Empowered cast (medium)

**Evidence:** `run.js:36` derives the countdown from `combo % empowerEvery`, and the relic changes `empowerEvery` mid-combo (`config.js:60`).

**Scenario:** at combo 9, the meter is flashing and the next cast is Empowered. Take QUICK SIGIL, "Empowered casts come two casts sooner". 9 % 8 = 1, so it is now 7 casts away. Across all combos, the first Sigil makes the next one later in 12 of 40 cases, by up to 6 casts.

**Fix:** store `castsLeft` and count it down. Taking the relic lowers it by 2, to no less than 1.

### F4. Burning the tail of the foe you're typing can fizzle you on the next (medium)

**Evidence:** `spells.js:36,66,83` and `combat.js:66` scorch without forgiving. `runes.js:59-60` assumes burning from the end "never disturbs a sequence you're halfway through".

**Scenario:** you are typing a 4-rune foe. Your previous Firebolt lands and burns its 4th rune. Your 3rd rune now casts, and the 4th, already on its way, is checked against the next foe.

**How likely:** it needs the burn to land within your reaction time of the last rune. The bot didn't hit it in its nine runs, so it is rarer than F1.

**Fix:** when a cast finishes a foe that was scorched in the last half second, set `run.forgive`. Time that in `update`; `scorchLeft` is counted down in `draw`.

### F5. An Empowered Storm rewrites the next foe's runes without forgiving (medium)

**Evidence:** `spells.js:139-141` lands instantly, inside the key press. At that moment `Enemies.target` is still the old foe, so the test in `combat.js:62` (`e.progress > 0 || e === Enemies.target`) fails for the one you are about to type.

**Scenario:** finish a 5-rune foe on your 10th cast, already reading the orc behind it. Storm hits the orc, its runes go from `LLL` to `RLR`, and your `L` fizzles the 10-combo you just earned. Spells with a flying bolt don't do this, because the target has been updated by the time they land.

**Fix:** set `run.forgive` for any Empowered area spell, as `Spells.nova` does.

### F6. Pressing `?` doesn't close Help on keyboards where it needs Shift (low)

**Evidence:** `loop.js:39` closes on any key, so Shift closes it. The `/` arrives some frames later and `loop.js:40` opens it again.

**Scenario:** open Help with `?`, press `?` again. It blinks and stays open. Any other key closes it.

**Fix:** ignore lone modifier keys in `Input.anyKey()`.

### F7. At midnight, the challenge you start isn't the one you were shown (low)

**Evidence:** `loop.js:46` fills in the screen when it opens; `round.js:40` asks for the date again when the round starts.

**Scenario:** open the challenge at 23:59:50 and read GLASS TOWER. Press Space at 00:00:10 and get BAT SWARM.

**Fix:** keep the day that `describeDaily` showed and pass it to `Round.prepare`.

### F8. Screens opened over another one forget what's underneath (low)

**Evidence:** `wizard.js:31` and `game.js:54` test `Round.state` for exactly `'over'` and `'paused'`.

- After the tower falls, open Help or the challenge screen: the dead wizard is standing there again.
- Pause, then open Help: animation starts running again. Callouts fade and debris falls behind a paused game, and the rune bar is hidden until you resume.

The rules stay frozen, so the round itself is safe.

**Fix:** hide the wizard when `run.hearts <= 0`, and have `Round` expose whether a round is paused, whatever is on top of it.

### F9. "NOVA READY!" is only said once if you lose the charge (low)

**Evidence:** `novaAnnounced` (`casting.js:47-51`) is cleared only by firing. Fizzle at 100%, recharge from 92%, and nothing is announced.

**Fix:** clear it whenever mana drops below full.

### F10. Saved bests can be overwritten by worse ones (low)

**Evidence:** `round.js:7` and `run.js:5` read the bests once, when the page loads, and later saves don't look again.

- Two windows open: one saves 999,999, then the other, which loaded an older best, saves 500,000 over it. Reproduced by changing the stored value.
- `#day=` plays share the single `dailyBest` slot, so playing another day's challenge erases today's best. Traced.

**Fix:** read the stored value again before saving. Don't save `dailyBest` when `#day` is set.

### F11. No Nova's first gift is never named (low)

**Evidence:** `waves.js:81` keeps one `gift`, and the second choice overwrites it before `announce` runs at `waves.js:83`. Every other relic gets its name called out.

**Fix:** call out each gift's name as it is taken.

### Worth a decision, not counted as bugs

- **Nova on an empty field.** `casting.js:77` blocks it during a relic choice ("no wasting it on an empty field"), but Space between waves still spends a full bar on nobody. Reproduced.
- **Losing focus doesn't pause.** `input.js:27` notices `blur` only to release held keys. In a tiling desktop the game stays visible and the horde keeps marching while you type elsewhere.
- `FIXED_SEED` (`platform.js:24`) is never read.

## Fixes

| | Change |
| --- | --- |
| F1, F5 | `followAim` (`casting.js`) remembers the foe and sequence the next rune is for. If either changes other than by the player's own key, a wrong rune is forgiven for `FORGIVE` (0.5 s). This replaces the separate rules in `splash` and the Nova. |
| F2 | `repelHorde` sets `run.forgive`; the dead queue clear is gone. |
| F3 | `run.toEmpowered` counts down to the next Empowered cast. Quick Sigil takes 2 off it, never below 1. |
| F4 | `Runes.scorch` notes the time, and finishing a foe burnt in the last 0.5 s forgives the next stray key. |
| F6 | `Input.anyKey` ignores Shift, Ctrl, Alt, Super and Caps Lock. |
| F7 | The loop keeps the day it described and starts that one. |
| F8 | `Round.paused` is true with Help on top, and the wizard is hidden whenever there are no hearts. |
| F9 | The Nova is announced each time it becomes ready. |
| F10 | Bests are read again before saving. A `#day` score isn't saved, nor an older day's over a newer one's. |
| F11 | Both gifts are named in the wave 1 callout. |

**Checked:** `test/run.sh` has a regression check for every finding, and passes. It also checks that the player's own mistakes still fizzle. The same bot went from 13 to 26 misses a run to 0 to 7, about 2 on average.

**What the bot still trips on:** a stray key can match the new foe's first rune by luck, which puts the player one rune ahead; and two foes behind the target can swap places within the player's reaction time. Closing these would mean dropping some keys the player meant, so they were left.

## Proposed explicit machines

**Typing focus** (F1, F2, F4, F5): one place decides whether a wrong key is the player's fault.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Typing: a foe comes on screen
    Typing --> Typing: right rune
    Typing --> Stunned: wrong rune
    Stunned --> Typing: 0.3 s
    Typing --> Moved: foe or its runes changed, not by a key
    Moved --> Typing: right rune, or 0.5 s
    Moved --> Moved: wrong rune, dropped
    Typing --> Idle: cast, nobody left
    Moved --> Idle: nobody left
```

**Screens** (F6 to F8): what is being played, with Help and the challenge as layers on top.

```mermaid
stateDiagram-v2
    [*] --> Title
    Title --> Playing: Space
    Playing --> Paused: Esc
    Paused --> Playing: Esc
    Playing --> Over: tower falls
    Over --> Playing: Space
    state Layer {
        [*] --> None
        None --> Help: ?
        Help --> None: any key but a modifier
        None --> Daily: T, remembers the day shown
        Daily --> None: Esc, or Space starts that day
    }
```

## TLA+ results

Checker: **everystate 0.4.6**. Java isn't installed, so nothing was cross-checked with TLC. The counterexamples were matched to the code, and the same failures were reproduced in the game.

| Model | Config | Checked | Bounds | Outcome | Distinct states |
| --- | --- | --- | --- | --- | --- |
| [TypingFocus](tla/TypingFocus.tla) | `_knockback` | `NoUnfairFizzle` | 2 foes, 2 runes, 2 hp | **Violated**, 7 steps (F1) | 211 |
| | `_overtake` | `NoUnfairFizzle` | 2 foes, 1 hp | **Violated**, 4 steps (F1) | 29 |
| | `_hurt` | `NoUnfairFizzle` | 2 foes, 1 hp | **Violated**, 4 steps (F2) | 45 |
| | `_splash` | `NoUnfairFizzle` | 2 foes, 1 hp | **Violated**, 5 steps (F4) | 299 |
| | `_calm` (no events) | `NoUnfairFizzle` | 2 foes, 1 hp | Passed | 78 |
| | `_structure` | `TypeOK`, `DoomedIffTyped` | 3 foes, 2 runes, 2 hp | Passed | 13,380,680 |
| | `_fixed` (all events) | `NoUnfairFizzle` and both above | 2 foes, 2 runes, 2 hp | **Passed** | 168,471 |
| [Screens](tla/Screens.tla) | `_RoundKept` | A round in progress is never lost | 1 midnight | Passed | 544 |
| | `_QuestionMarkClosesHelp` | `?` closes Help | 1 midnight | **Violated** (F6) | 34 |
| | `_PlayedIsShown` | Challenge played is the one shown | 1 midnight | **Violated** (F7) | 31 |
| | `_FallenWizardGone` | Fallen wizard stays hidden | 1 midnight | **Violated** (F8) | 23 |
| [WaveFlow](tla/WaveFlow.tla) | `WaveFlow` | Choices only on an empty field, at most one a wave, and every run goes on | 4 waves, 3 foes each, 2 gifts | Passed | 319 |

The `_fixed` configs model the code after the fixes; the others, as audited. For violated rows, the count is how far the search got before it stopped.

Reading the results:

- `TypingFocus` assumes the two foes' runes differ. In play they match by luck about one time in four, so a violation means "can fizzle".
- `_fixed` assumes the player reacts within the 0.5 s of forgiveness.
- It stops at the first fizzle, so `_structure` says nothing about what follows one.
- F5 isn't in the model, which has no reading ahead. It rests on the reproduction alone.
- `WaveFlow`'s liveness assumes the player eventually picks a relic, and every foe is either cast at or arrives. Breaking the spec on purpose in two ways was caught both times.

To run again: `everystate -config TypingFocus_knockback.cfg TypingFocus.tla` in `audit/tla/`, and `test/run.sh` for the game itself.

## Not covered

- `src/art/`, `styles.css`, and how it looks in light and dark themes.
- Real play by a person: the timing in F1 and F4 comes from scripted keys and a bot.
- Game Vibes itself, including what it does with the page when you leave and come back.
- Balance, except where a rule contradicts its own description.
- M5 to M8 weren't modelled. M5 was enumerated, and the others were read and tested.

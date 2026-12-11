'use strict';
// Arrowmancer's data and balance: the numbers to change when tuning. No behaviour lives here.

const WIZARD_X = -9.4;                 // where the wizard stands, in world units; foes come from the right
const MAX_HEARTS = 5;
const DRAGON_EVERY = 5;                // a dragon comes every fifth wave
const EMPOWER_EVERY = 10;              // every 10th cast in a combo is EMPOWERED and becomes the `big` spell

// Runes: up, right, down, left.
const DIRS = ['U', 'R', 'D', 'L'];
const OPPOSITE = { U: 'D', D: 'U', L: 'R', R: 'L' };
const KEY_DIR = { ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R' };
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];   // one per rune pressed in a row

// Points multiplier for a combo, up to 4× at 30 casts.
const comboMultiplier = combo => 1 + Math.min(combo, 30) * 0.1;

// The Nova bar runs from 0 to 100.
const MANA = { full: 100, perRune: 3, fizzle: 8 };

// Each kind of foe.
//   points     per rune and hit point         burst   colours it bursts into (see art/colors.js)
//   frameRate  animation frames a second      knockback   how far a hit that doesn't kill shoves it
//   stats(n)   on wave n: speed, len (runes), and optionally hp, baseY (height it flies at),
//              cursedChance (of each rune)
const steps = (from, every, n, max) => Math.min(from + Math.floor(n / every), max);
const ENEMIES = {
  goblin: {
    points: 10, burst: ['g', 'G', 'n'], frameRate: 5, knockback: 1.4,
    stats: n => ({ speed: 1.3 + n * 0.07, len: steps(3, 2, n - 1, 6) }),
  },
  bat: {
    points: 8, burst: ['m', 'M', 'e'], frameRate: 8, knockback: 1.4,
    stats: n => ({ speed: 2.2 + n * 0.08, len: n >= 6 ? 3 : 2, baseY: 3.0 + random() * 1.4 }),
  },
  skeleton: {
    points: 12, burst: ['w', 'W', 'D'], frameRate: 5, knockback: 1.4,
    stats: n => ({ speed: 1.1 + n * 0.05, len: steps(4, 5, n, 7) }),
  },
  orc: {
    points: 15, burst: ['g', 'd', 'n'], frameRate: 5, knockback: 1.4,
    stats: n => ({ speed: 0.8 + n * 0.04, len: steps(3, 4, n, 6), hp: n >= 8 ? 3 : 2 }),
  },
  shaman: {
    points: 15, burst: ['m', 'w', 'y'], frameRate: 5, knockback: 1.4, alwaysCursed: true,
    stats: n => ({ speed: 1.2 + n * 0.04, len: steps(3, 5, n, 6), cursedChance: 0.4 }),
  },
  dragon: {
    points: 60, burst: ['r', 'y', 'o', 'R'], frameRate: 2.5, knockback: 1.2,
    stats: n => ({ speed: 2.2, len: steps(5, 10, n, 8), hp: 3 + Math.floor(n / 10), baseY: 4.0, cursedChance: n >= 10 ? 0.25 : 0 }),
  },
  fireball: {
    points: 5, burst: ['o', 'y', 'r'], frameRate: 10, knockback: 1.4, neverCursed: true,
    stats: n => ({ speed: 3.1 + n * 0.03, len: 2 }),
  },
};

// From wave 7 any foe may carry cursed runes, a little more often each wave.
const lateCurseChance = n => n >= 7 ? Math.min(0.25, (n - 6) * 0.04) : 0;

// Who marches in an ordinary wave: the wave each kind first comes in, and how common it is. A new kind
// of foe leads its first wave.
const HORDE = [
  { type: 'goblin', from: 1, weight: 4 },
  { type: 'bat', from: 2, weight: 2 },
  { type: 'skeleton', from: 2, weight: 1.6 },
  { type: 'orc', from: 3, weight: 1.3 },
  { type: 'shaman', from: 4, weight: 1.5 },
];
const WAVE_LEADER = { 1: 'goblin', 2: 'bat', 3: 'orc', 4: 'shaman' };

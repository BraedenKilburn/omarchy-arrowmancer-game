'use strict';
// Arrowmancer's data and balance: the numbers to change when tuning. No behaviour lives here.

const WIZARD_X = -9.4;                 // where the wizard stands, in world units; foes come from the right
const MAX_HEARTS = 5;
const DRAGON_EVERY = 5;                // a dragon comes every fifth wave
const RELIC_EVERY = 2;                 // a choice of relics comes after every second wave
const FORGIVE = 0.5;                   // seconds of ignoring wrong runes after what's being typed changes: time to react

// Runes: up, right, down, left.
const DIRS = ['U', 'R', 'D', 'L'];
const OPPOSITE = { U: 'D', D: 'U', L: 'R', R: 'L' };
const KEY_DIR = { ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R' };
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];   // one per rune pressed in a row

// Points multiplier for a combo, up to 4× at 30 casts.
const comboMultiplier = combo => 1 + Math.min(combo, 30) * 0.1;

// The Nova bar runs from 0 to 100.
const MANA = { full: 100, perRune: 3, fizzle: 8 };

// What relics and daily twists can change about a run, as it starts.
const BASE_PERKS = {
  empowerEvery: 10,                    // every 10th cast in a combo is EMPOWERED and becomes the `big` spell
  manaRate: 1,                         // how fast runes charge the Nova
  novaPoints: 0.5, novaHits: 1,        // share of a foe's points the Nova scores; hits it lands on a dragon
  fireScorch: 1, fireRadius: 2.6,      // runes Firebolt burns, and how far from the target
  frostSeconds: 3, frostReach: 5,      // how long Frost Lance slows, and how far behind the target
  chains: 2,                           // foes Lightning chains to
  wards: 0,                            // fizzles forgiven each wave
  maxHearts: MAX_HEARTS,
  nova: true,                          // whether there is a Nova at all
  curseChance: 0,                      // of each rune, if a foe's own chance isn't higher
  cursedPoints: 1,                     // multiplies the points of a foe with a cursed rune
};

// Today's challenge bends one rule. The twists take turns, a day each.
//   perks   what it changes from BASE_PERKS       gifts   relics to choose before the first wave
//   horde   weights to use instead of HORDE's; a kind named here comes from the first wave
const TWISTS = [
  { name: 'CURSED DAY', text: 'Nearly half of all runes are cursed: press the opposite way on jagged red tiles. Foes carrying one score double.', perks: { curseChance: 0.45, cursedPoints: 2 } },
  { name: 'GLASS TOWER', text: 'You have a single heart, and no way to gain more. But every 5th cast in a row is Empowered, not every 10th.', perks: { maxHearts: 1, empowerEvery: 5 } },
  { name: 'BAT SWARM', text: 'The sky is full of bats: short runes, but they come at you fast.', horde: { bat: 24 } },
  { name: 'NO NOVA', text: 'Your Nova is gone, so Space won’t save you. To make up for it, you choose two relics before the first wave.', perks: { nova: false }, gifts: 2 },
];
// `day` is a number like 20260131.
function twistOn(day) {
  const days = Date.UTC(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100) / 86400000;
  return TWISTS[days % TWISTS.length];
}

// The relics on offer between waves.
//   take(perks)   what it does      max   how many of it a run can have (default: no limit)
//   when()        whether it may be offered now       id    its icon in RELIC_ART (art/pixel-art.js)
//   ready()       lights it on the shelf: about to matter      spent()   dims it: used up for now
//   instant       does its work at once, so it isn't kept on the shelf
const RELICS = [
  { id: 'ember', name: 'EMBER RING', text: 'Firebolt burns one more rune, and reaches further', max: 2, take: p => { p.fireScorch++; p.fireRadius += 1; } },
  { id: 'frost', name: 'DEEP FROST', text: 'Frost Lance slows everyone behind its target, for longer', max: 1, take: p => { p.frostSeconds += 2; p.frostReach = Infinity; } },
  { id: 'rod', name: 'STORM ROD', text: 'Lightning chains to two more foes', max: 1, take: p => { p.chains += 2; } },
  { id: 'sigil', name: 'QUICK SIGIL', text: 'Empowered casts come two casts sooner', max: 2, when: () => run.perks.empowerEvery > 4, ready: () => run.toEmpowered === 1, take: p => { p.empowerEvery -= 2; run.toEmpowered = Math.max(1, run.toEmpowered - 2); } },
  { id: 'well', name: 'MANA WELL', text: 'Runes charge the Nova 20% faster', max: 2, when: () => run.perks.nova, take: p => { p.manaRate *= 1.2; } },
  { id: 'nova', name: 'NOVA HEART', text: 'Nova scores full points and hits dragons twice, but charges 20% slower', max: 1, when: () => run.perks.nova, ready: () => run.mana >= MANA.full, take: p => { p.novaPoints = 1; p.novaHits = 2; p.manaRate *= 0.8; } },
  { id: 'ward', name: 'WARD STONE', text: 'The first wrong rune of each wave is forgiven', max: 1, spent: () => run.wards === 0, take: p => { p.wards++; run.wards++; } },
  { id: 'heart', name: 'HEARTSTONE', text: 'Mend two hearts now', instant: true, when: () => run.hearts < run.perks.maxHearts, take: () => { run.hearts = Math.min(run.perks.maxHearts, run.hearts + 2); } },
];

// How hard wave n comes. Past wave 10 the gaps keep closing and foes gain speed on top of their own
// stats, to outrun the player's relics: every run should end.
//   count   foes in the wave             gap         seconds between them
//   haste   multiplies their speed       escortGap   seconds between a dragon's escorts
//   pause   seconds before the wave      rush        seconds to the next foe when nobody is left to type at
const PACE = {
  count: n => n <= 10 ? 5 + n * 2 : 15 + n,
  gap: n => n <= 11 ? 3.3 - n * 0.2 : Math.max(0.3, 1.1 * 0.92 ** (n - 11)),
  escortGap: n => Math.max(1.5, 5 - Math.max(0, n - 5) * 0.2),
  haste: n => 1 + Math.max(0, n - 10) * 0.04,
  pause: n => n <= 10 ? 2.6 : 1.6,
  rush: 0.2,
};

// Each kind of foe.
//   name       who beat you, on the end screen
//   points     per rune and hit point         burst   colours it bursts into (see art/colors.js)
//   frameRate  animation frames a second      knockback   how far a hit that doesn't kill shoves it
//   stats(n)   on wave n: speed, len (runes), and optionally hp, baseY (height it flies at),
//              cursedChance (of each rune)
const steps = (from, every, n, max) => Math.min(from + Math.floor(n / every), max);
const ENEMIES = {
  goblin: {
    name: 'a goblin', points: 10, burst: ['g', 'G', 'n'], frameRate: 5, knockback: 1.4,
    stats: n => ({ speed: 1.3 + n * 0.07, len: steps(3, 2, n - 1, 6) }),
  },
  bat: {
    name: 'a bat', points: 8, burst: ['m', 'M', 'e'], frameRate: 8, knockback: 1.4,
    stats: n => ({ speed: 2.2 + n * 0.08, len: n >= 6 ? 3 : 2, baseY: 3.0 + random() * 1.4 }),
  },
  skeleton: {
    name: 'a skeleton', points: 12, burst: ['w', 'W', 'D'], frameRate: 5, knockback: 1.4,
    stats: n => ({ speed: 1.1 + n * 0.05, len: steps(4, 5, n, 7) }),
  },
  orc: {
    name: 'an orc', points: 15, burst: ['g', 'd', 'n'], frameRate: 5, knockback: 1.4,
    stats: n => ({ speed: 0.8 + n * 0.04, len: steps(3, 4, n, 6), hp: n >= 8 ? 3 : 2 }),
  },
  shaman: {
    name: 'a shaman', points: 15, burst: ['m', 'w', 'y'], frameRate: 5, knockback: 1.4, alwaysCursed: true,
    stats: n => ({ speed: 1.2 + n * 0.04, len: steps(3, 5, n, 6), cursedChance: 0.4 }),
  },
  dragon: {
    name: 'a dragon', points: 60, burst: ['r', 'y', 'o', 'R'], frameRate: 2.5, knockback: 1.2,
    stats: n => ({ speed: 2.2, len: steps(5, 10, n, 8), hp: 3 + Math.floor(n / 10), baseY: 4.0, cursedChance: n >= 10 ? 0.25 : 0 }),
  },
  fireball: {
    name: 'a dragon’s fireball', points: 5, burst: ['o', 'y', 'r'], frameRate: 10, knockback: 1.4, neverCursed: true,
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

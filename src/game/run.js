'use strict';
// The state of the current run that more than one system needs. Everything else stays with the system
// that owns it: foes in Enemies, flying spells in Spells, animation timers in whatever is animated.

const run = { bestCombo: saved.get('bestCombo', 0) };     // the best combo outlives the run

function resetRun() {
  const twist = Round.daily ? twistOn(Round.daily) : null, perks = { ...BASE_PERKS, ...twist?.perks };
  Object.assign(run, {
    seed: Round.daily || Math.floor(random() * 2 ** 32),   // a daily challenge's is its date
    twist,               // the daily challenge's, from TWISTS; null in an ordinary run
    perks,               // the numbers that the twist and the relics taken so far have changed
    time: 0,
    wave: 1,
    hearts: perks.maxHearts,
    mana: 0,             // the Nova bar, up to MANA.full
    kills: 0,
    runes: 0,            // pressed right
    misses: 0,           // pressed wrong
    typing: 0,           // seconds with a foe to type at
    combo: 0,
    longestCombo: 0,
    toEmpowered: perks.empowerEvery,   // casts until the next EMPOWERED one: 1 means the very next
    stun: 0,             // seconds left of dropping keys after a fizzle
    forgive: 0,          // seconds left of ignoring wrong keys, after the foe being typed changed
    grace: 0,            // seconds left of the horde standing still, after the wizard is hurt
    wards: 0,            // wrong runes still forgiven this wave, from the Ward Stone
    typed: [],           // runes pressed but not yet cast, in order
  });
}

// Starts the random sequence afresh for a part of the run, so that how the player has fared so far doesn't
// change the waves and relics still to come: a daily challenge sends everyone the same.
function reseed(part) { random.reseed(run.seed + Math.imul(part, 0x9e3779b1)); }

// Counts a cast; returns whether it's an EMPOWERED one.
function addCombo() {
  run.combo++;
  run.longestCombo = Math.max(run.longestCombo, run.combo);
  if (run.combo > run.bestCombo) {
    run.bestCombo = Math.max(run.combo, saved.get('bestCombo', 0));   // another window may have saved a better one
    saved.set('bestCombo', run.bestCombo);
  }
  if (--run.toEmpowered > 0) return false;
  run.toEmpowered = run.perks.empowerEvery;
  return true;
}

function loseCombo() { run.combo = 0; run.toEmpowered = run.perks.empowerEvery; }

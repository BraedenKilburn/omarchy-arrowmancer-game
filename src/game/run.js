'use strict';
// The state of the current run that more than one system needs. Everything else stays with the system
// that owns it: foes in Enemies, flying spells in Spells, animation timers in whatever is animated.

const run = { bestCombo: saved.get('bestCombo', 0) };     // the best combo outlives the run

function resetRun() {
  Object.assign(run, {
    time: 0,
    wave: 1,
    hearts: MAX_HEARTS,
    mana: 0,             // the Nova bar, up to MANA.full
    kills: 0,
    combo: 0,
    longestCombo: 0,
    stun: 0,             // seconds left of dropping keys after a fizzle
    forgive: 0,          // seconds left of ignoring wrong keys, after a splash changed the foe being typed
    grace: 0,            // seconds left of the horde standing still, after the wizard is hurt
    typed: [],           // runes pressed but not yet cast, in order
  });
}

function addCombo() {
  run.combo++;
  run.longestCombo = Math.max(run.longestCombo, run.combo);
  if (run.combo > run.bestCombo) { run.bestCombo = run.combo; saved.set('bestCombo', run.bestCombo); }
}

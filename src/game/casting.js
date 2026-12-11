'use strict';
// The player's keys: runes typed at the nearest foe, and Space for the Nova.

const Casting = (() => {
  let novaAnnounced = false;
  let aim = null;                                         // { foe, seq } the next rune is for, as the player last saw it

  const aimAt = foe => foe && { foe, seq: foe.seq };

  // Runes go to the nearest foe, which can change under the player's fingers: another foe cuts in front or
  // comes back from a hit, or a spell kills this one or gives it new runes. Then the next stray key is forgiven.
  function followAim() {
    const now = aimAt(Enemies.nearest());
    if (aim && (now?.foe !== aim.foe || now?.seq !== aim.seq)) run.forgive = FORGIVE;
    aim = now;
  }

  function fizzle(e) {
    e.progress = 0;
    run.combo = 0; run.stun = 0.3; run.mana = Math.max(0, run.mana - MANA.fizzle);
    RuneBar.shake();
    Sound.tone(140, 0.25, 'sawtooth', 70, 0.12); Sound.noise(0.2, 0.15, 700);
    Particles.emit(Wizard.orb.x, Wizard.orb.y, ['D', 'd'], 16, 2, 0.8, 3);
    Hud.callout('FIZZLE!', Colors.hex.d, 0.7);
    Shake.atLeast(0.15);
  }

  // The Ward Stone: the wrong rune is dropped, and so are others that come straight after it.
  function ward() {
    run.wards--; run.forgive = FORGIVE;
    Relics.used('ward');
    Particles.emit(Wizard.orb.x, Wizard.orb.y, ['c', 'W'], 30, 5, 0.6, 0);
    Sound.tone(1200, 0.25, 'triangle', 700, 0.1);
    Hud.callout('WARDED!', PALETTE.cyan, 0.8);
  }

  function press(direction) {
    const e = Enemies.nearest();
    if (!e) return;
    if (direction !== Runes.needed(e)) {
      // What was being typed just changed (see followAim), so drop the stray key instead.
      if (run.forgive > 0) return;
      run.misses++;
      if (run.wards > 0) ward(); else fizzle(e);
      return;
    }
    const i = e.progress++, note = NOTES[Math.min(i, NOTES.length - 1)];
    run.runes++;
    if (run.perks.nova) run.mana = Math.min(MANA.full, run.mana + MANA.perRune * run.perks.manaRate);
    Sound.tone(note, 0.09, 'square', note * 1.02, 0.07);
    RuneBar.sparkle(i, e.len);
    if (e.progress < e.live) return;
    aim = aimAt(Enemies.nearest(e));                      // the player moves on to this one, before the spell can change it
    if (run.time - e.scorchedAt < FORGIVE) run.forgive = FORGIVE;   // the runes just burnt may already be on their way
    Spells.cast(e);
  }

  function updateNova() {
    if (Input.wasPressed('action')) {
      if (!run.perks.nova) { Sound.tone(110, 0.08, 'square', 100, 0.05); Hud.callout('NO NOVA TODAY', Colors.hex.d, 0.8); return; }
      if (run.mana >= MANA.full) { Spells.nova(); novaAnnounced = false; }
      else { Sound.tone(110, 0.08, 'square', 100, 0.05); Hud.callout(`NOVA ${Math.floor(run.mana)}%`, Colors.hex.d, 0.6); }
    }
    if (run.mana >= MANA.full && !novaAnnounced) {
      novaAnnounced = true;
      Relics.used('well');
      Hud.callout('NOVA READY!', PALETTE.magenta, 1.6);
      Sound.fanfare([784, 988, 1175], 70, 'triangle');
    }
  }

  return {
    build() {
      // Runes are queued in the order they were pressed, however fast the player types.
      addEventListener('keydown', event => {
        if (Round.playing && !event.repeat && KEY_DIR[event.code]) run.typed.push(KEY_DIR[event.code]);
      });
    },

    reset() { novaAnnounced = false; aim = null; },

    update(dt) {
      run.stun = Math.max(0, run.stun - dt);
      run.forgive = Math.max(0, run.forgive - dt);
      followAim();
      if (aim) run.typing += dt;
      while (run.typed.length) {
        const direction = run.typed.shift();
        if (Relics.offering) Relics.press(direction);
        else if (run.stun <= 0) { followAim(); press(direction); }
      }
      if (!Relics.offering) updateNova();                 // no wasting it on an empty field
    },
  };
})();

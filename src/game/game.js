'use strict';
// Arrowmancer. A wizard holds the tower against a marching horde. Every foe carries a line of arrow
// runes; press them in order to cast a spell at the nearest foe. A wrong rune fizzles and resets that
// foe's runes. Cursed runes (jagged red tiles) mean press the opposite way. Correct runes charge a Nova
// (Space) that blasts everything on screen. Every fifth wave a dragon comes.
//
// This file only puts the systems together, in the order they run.

const Arrowmancer = (() => {
  let time = 0;                                           // of the animation: runs on between rounds

  return {
    build() {
      for (const part of [Scenery, Wizard, RuneBar, Hud, Particles, Casting]) part.build();
    },

    resized() {
      for (const part of [View, Particles, Hud]) part.resized();
    },

    themeChanged() {
      Colors.refresh();
      Sprites.repaint();
      Hud.themeChanged();
    },

    reset() {
      resetRun();
      Round.score = 0;
      for (const part of [Enemies, Spells, Debris, Waves, Casting, Wizard, RuneBar, Hud]) part.reset();
    },

    update(dt) {
      run.time += dt;
      Waves.update(dt);
      Casting.update(dt);
      Enemies.update(dt, Combat.hurtWizard);
      if (!Round.playing) return;                         // the tower fell
      Spells.update(dt);
      Enemies.target = Enemies.nearest();
    },

    draw(dt) {
      if (Round.state === 'paused') return;
      time += dt;
      for (const part of [Scenery, Wizard, Debris, Enemies, RuneBar, Spells, Particles, Hud]) part.draw(dt, time);
    },
  };
})();

'use strict';
// Arrowmancer. A wizard holds the tower against a marching horde. Every foe carries a line of arrow
// runes; press them in order to cast a spell at the nearest foe. A wrong rune fizzles and resets that
// foe's runes. Cursed runes (jagged red tiles) mean press the opposite way. Correct runes charge a Nova
// (Space) that blasts everything on screen. Every fifth wave a dragon comes, and every
// second one ends with a choice of relics.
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
      Relics.themeChanged();
    },

    // Fills in the challenge's screen, and its name wherever it's offered.
    describeDaily(day, nextDay) {
      for (const element of document.querySelectorAll('.twist-name')) element.textContent = twistOn(day).name;
      $('twist-text').textContent = twistOn(day).text;
      $('twist-next').textContent = twistOn(nextDay).name;
    },

    reset() {
      resetRun();
      Round.score = 0;
      for (const part of [Enemies, Spells, Debris, Waves, Relics, Casting, Wizard, RuneBar, Hud]) part.reset();
    },

    update(dt) {
      run.time += dt;
      Waves.update(dt);
      Relics.update(dt);
      Casting.update(dt);
      Enemies.update(dt, Combat.hurtWizard);
      if (!Round.playing) return;                         // the tower fell
      Spells.update(dt);
      Enemies.target = Enemies.nearest();
    },

    draw(dt) {
      Music.draw();
      if (Round.paused) return;
      time += dt;
      for (const part of [Scenery, Wizard, Debris, Enemies, RuneBar, Spells, Particles, Hud, Relics]) part.draw(dt, time);
    },
  };
})();

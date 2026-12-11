'use strict';
// Damage: foes taking hits and dying, and foes reaching the wizard.

const Combat = (() => {
  function breakArmor(e) {
    const { w, h } = Sprites.kinds.orc, helm = e.hp === 2 && e.maxHp === 3;
    const x = e.x + (helm ? 0 : -w / 2 + 0.6), y = e.y + (helm ? h - 0.6 : 0.9);
    Debris.fling(helm ? 'helmPiece' : 'shieldPiece', x, y);
    Particles.emit(x, y + 0.5, ['d', 'D', 'W', 'y'], 22, 6, 0.5);
    Sound.tone(1400, 0.12, 'square', 900, 0.08); Sound.tone(2100, 0.2, 'triangle', 1800, 0.05); Sound.noise(0.15, 0.15, 5000);
  }

  // Takes one hit point: the foe dies, or is shoved back with a fresh sequence.
  function hit(e) {
    e.hp--;
    if (e.hp <= 0) return kill(e);
    const x = e.x, y = Enemies.middleY(e), { burst, knockback } = ENEMIES[e.type];
    e.doomed = false; e.flash = 0.3;
    if (e.type === 'orc') breakArmor(e);
    e.x += knockback;
    Runes.assign(e);
    Sound.noise(0.25, 0.2, 1200); Sound.tone(220, 0.15, 'square', 110, 0.1);
    Particles.emit(x, y, burst, 18, 5, 0.5);
    Shake.atLeast(0.2);
  }

  function kill(e, multiplier = comboMultiplier(run.combo)) {
    const { points, burst } = ENEMIES[e.type], isDragon = e.type === 'dragon';
    const cursed = e.cursed.some(Boolean) ? run.perks.cursedPoints : 1;
    Round.score += Math.round(points * e.len * e.maxHp * multiplier * cursed);
    run.kills++;
    Hud.popScore();
    Particles.emit(e.x, Enemies.middleY(e), burst, isDragon ? 120 : 28, isDragon ? 9 : 6, 0.7);
    Sound.noise(0.3, 0.22, 900); Sound.tone(180, 0.2, 'square', 60, 0.1);
    if (isDragon) {
      Shake.amount = 0.7; Hud.flash(PALETTE.yellow, 0.4);
      Hud.callout('DRAGON SLAIN!', PALETTE.yellow, 2);
      Sound.fanfare([392, 523, 659, 784, 1047, 1319], 110);
    }
    Enemies.remove(e);
  }

  // Shove the nearby horde back and hold it briefly so the player can recover. Keys typed at the foe
  // that just hit are dropped instead of fizzling on the next one.
  function repelHorde() {
    run.grace = 0.9; run.stun = 0; run.typed.length = 0;
    for (const e of Enemies.all) {
      if (e.type === 'dragon' || e.doomed) continue;
      e.x += 5 * THREE.MathUtils.clamp(1 - (e.x - WIZARD_X) / 12, 0, 1);
      e.progress = 0;
    }
    Particles.fan(WIZARD_X + 1, 1.2, ['c'], 40, { vx: 10, from: -Math.PI / 2, sweep: Math.PI });
  }

  return {
    hit, kill,
    canHit: e => Enemies.has(e) && !e.doomed,

    // Splash damage from a spell. If that foe was the one being typed, the next stray key is forgiven.
    splash(e) {
      if (!this.canHit(e)) return;
      if (e.progress > 0 || e === Enemies.target) run.forgive = 0.5;
      hit(e);
    },

    scorch(e, runes, colors) {
      if (this.canHit(e) && Runes.scorch(e, runes, colors)) Sound.noise(0.2, 0.08, 1800);
    },

    // A foe got to the wizard: lose a heart, and the round with the last one.
    hurtWizard(e) {
      run.hearts--; run.combo = 0;
      Wizard.hurt();
      Shake.amount = 0.6; Hud.flash(PALETTE.red, 0.35);
      Sound.noise(0.5, 0.35, 500); Sound.tone(300, 0.4, 'square', 70, 0.14);
      Particles.emit(e.x, Enemies.middleY(e), ENEMIES[e.type].burst, 20, 5, 0.5);
      Enemies.remove(e);
      repelHorde();
      if (run.hearts <= 0) {
        Particles.emit(WIZARD_X, 1.2, ['a', 'A', 'w', 'y'], 60, 7, 0.9);
        Round.end(false, { title: 'THE TOWER FALLS', detail: `Felled by ${ENEMIES[e.type].name} on wave ${run.wave}`, stats: [
          ['Score', formatScore(Round.score)],
          ['Foes', run.kills],
          ['Max combo', `x${run.longestCombo}`],
          ['Accuracy', run.runes + run.misses ? `${Math.floor(run.runes / (run.runes + run.misses) * 100)}%` : '—'],
          ['Runes a second', run.runes ? (run.runes / run.typing).toFixed(1) : '—'],
        ] });
      }
    },
  };
})();

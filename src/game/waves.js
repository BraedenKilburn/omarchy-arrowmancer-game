'use strict';
// When foes come: a pause, a wave announced, its foes one by one, and the next once the field is clear.

const Waves = (() => {
  let queue = [], untilSpawn = 0, pause = 0, announced = false;

  const isDragonWave = n => n % DRAGON_EVERY === 0;

  // The foes of wave n, each with the gap in seconds before it comes.
  function compose(n) {
    if (isDragonWave(n)) {
      const escort = Array.from({ length: 2 + Math.floor(n / DRAGON_EVERY) }, (_, i) => ({ type: i % 2 ? 'goblin' : 'bat', gap: 5 }));
      return [{ type: 'dragon', gap: 0 }, ...escort];
    }
    const pool = HORDE.filter(({ from }) => n >= from), total = pool.reduce((sum, { weight }) => sum + weight, 0);
    const pick = () => {
      let r = random() * total;
      for (const { type, weight } of pool) if ((r -= weight) < 0) return type;
      return 'goblin';
    };
    const count = Math.min(5 + n * 2, 26), gap = Math.max(1.0, 3.3 - n * 0.2);
    return Array.from({ length: count }, (_, i) => {
      const picked = pick();
      return {
        type: i === 0 ? WAVE_LEADER[n] ?? picked : picked,
        gap: i % 4 === 3 ? gap * 0.4 : gap * (0.8 + random() * 0.4),   // every fourth comes in a pair
      };
    });
  }

  function announce(healed) {
    const n = run.wave;
    Hud.showWave(n);
    if (isDragonWave(n)) {
      Hud.callout('A DRAGON APPROACHES!', PALETTE.red, 2.6);
      Sound.noise(1.1, 0.25, 300); Sound.tone(160, 0.9, 'sawtooth', 55, 0.1);
    } else if (n === 1) {
      Hud.callout('PRESS THE RUNES IN ORDER!', PALETTE.yellow, 2.4);
    } else if (n === 4) {
      Hud.callout('CURSED RUNES: PRESS THE OPPOSITE WAY', PALETTE.red, 3.6);
      pause = 3.6;
    } else {
      Hud.callout(healed ? `WAVE ${n}  ·  +1 HEART` : `WAVE ${n}`, PALETTE.accent, 1.8);
    }
    if (n > 1) Sound.fanfare([523, 659, 784, 1047]);
  }

  // Clearing a wave scores; clearing a dragon's also heals.
  function clearWave() {
    const healed = isDragonWave(run.wave) && run.hearts < MAX_HEARTS;
    if (healed) run.hearts++;
    Round.score += run.wave * 25;
    run.wave++;
    pause = 2.6;
    announce(healed);
  }

  return {
    reset() { queue = []; untilSpawn = 0; pause = 1.8; announced = false; },

    update(dt) {
      if (!announced) { announced = true; announce(false); }
      if (pause > 0) {
        pause -= dt;
        if (pause <= 0) { queue = compose(run.wave); untilSpawn = 0; }
      } else if (queue.length) {
        untilSpawn -= dt;
        if (untilSpawn <= 0) {
          Enemies.spawn(queue.shift().type);
          untilSpawn = queue[0]?.gap ?? 0;
        }
      } else if (Enemies.none && Spells.none) {
        clearWave();
      }
    },
  };
})();

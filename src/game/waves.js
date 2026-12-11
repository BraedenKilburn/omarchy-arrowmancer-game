'use strict';
// When foes come: a pause, a wave announced, its foes one by one, and the next once the field is clear,
// after a choice of relics every few waves.

const Waves = (() => {
  let queue = [], untilSpawn = 0, pause = 0, announced = false, gifts = 0, gift = null;

  const isDragonWave = n => n % DRAGON_EVERY === 0;

  // The foes of wave n, each with the gap in seconds before it comes.
  function compose(n) {
    reseed(n * 2);
    if (isDragonWave(n)) {
      const escort = Array.from({ length: 2 + Math.floor(n / DRAGON_EVERY) }, (_, i) => ({ type: i % 2 ? 'goblin' : 'bat', gap: PACE.escortGap(n) }));
      return [{ type: 'dragon', gap: 0 }, ...escort];
    }
    const swaps = run.twist?.horde ?? {};
    const pool = HORDE.filter(({ type, from }) => n >= from || type in swaps).map(kind => ({ ...kind, weight: swaps[kind.type] ?? kind.weight }));
    const total = pool.reduce((sum, { weight }) => sum + weight, 0);
    const pick = () => {
      let r = random() * total;
      for (const { type, weight } of pool) if ((r -= weight) < 0) return type;
      return 'goblin';
    };
    const count = PACE.count(n), gap = PACE.gap(n);
    return Array.from({ length: count }, (_, i) => {
      const picked = pick();
      return {
        type: i === 0 ? WAVE_LEADER[n] ?? picked : picked,
        gap: i % 4 === 3 ? gap * 0.4 : gap * (0.8 + random() * 0.4),   // every fourth comes in a pair
      };
    });
  }

  // `relic` is the one just taken, whose name goes first: on a line of its own if the rest is long.
  function announce(healed, relic) {
    const n = run.wave;
    const say = (text, color, seconds) => Hud.callout(relic ? `${relic.name}!${text.length > 10 ? '\n' : '  ·  '}${text}` : text, color, seconds);
    Hud.showWave(n);
    if (isDragonWave(n)) {
      say('A DRAGON APPROACHES!', PALETTE.red, 2.6);
      Sound.noise(1.1, 0.25, 300); Sound.tone(160, 0.9, 'sawtooth', 55, 0.1);
    } else if (n === 1) {
      say(run.twist ? `${run.twist.name}!` : 'PRESS THE RUNES IN ORDER!', PALETTE.yellow, 2.4);
    } else if (n === 4) {
      say('CURSED RUNES: PRESS OPPOSITE!', PALETTE.red, 3.6);
      pause = 3.6;
    } else {
      say(healed ? `WAVE ${n}  ·  +1 HEART` : `WAVE ${n}`, PALETTE.accent, relic ? 2.4 : 1.8);
    }
    if (n > 1) Sound.fanfare([523, 659, 784, 1047]);
  }

  // Clearing a wave scores; clearing a dragon's also heals.
  function clearWave() {
    const healed = isDragonWave(run.wave) && run.hearts < run.perks.maxHearts;
    if (healed) run.hearts++;
    Round.score += run.wave * 25;
    const next = relic => nextWave(healed, relic);
    reseed(run.wave * 2 + 1);
    if (run.wave % RELIC_EVERY !== 0 || !Relics.offer(next)) next();
  }

  function nextWave(healed, relic) {
    run.wave++;
    run.wards = run.perks.wards;
    pause = PACE.pause(run.wave);
    announce(healed, relic);
  }

  // Nobody to type at, nor will there be: every foe left is about to die.
  const fieldIsClear = () => Enemies.all.every(e => e.doomed && e.hp === 1);

  return {
    reset() { queue = []; untilSpawn = 0; pause = 1.8; announced = false; gifts = run.twist?.gifts ?? 0; gift = null; },

    update(dt) {
      if (Relics.offering) return;
      if (gifts > 0) {
        reseed(--gifts);                                  // 0 and 1: no wave uses them
        if (Relics.offer(relic => { gift = relic; })) return;
      }
      if (!announced) { announced = true; announce(false, gift); }
      if (pause > 0) {
        pause -= dt;
        if (pause <= 0) { queue = compose(run.wave); untilSpawn = 0; }
      } else if (queue.length) {
        if (fieldIsClear()) untilSpawn = Math.min(untilSpawn, PACE.rush);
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

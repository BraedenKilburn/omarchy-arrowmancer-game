'use strict';
// The line of runes a foe carries. On each foe:
//   seq       directions, in order              cursed    which of them mean the opposite way
//   progress  how many have been pressed        live      runes from this index on are scorched: shown
//                                                         charred, and already counted as done
//   runes     the tiles over its head: { group, tiles }

const Runes = (() => {
  const TILE = new THREE.PlaneGeometry(1.1, 1.1), SPACING = 1.2;

  function makeTiles(e) {
    if (e.runes) scene.remove(e.runes.group);
    const group = new THREE.Group();
    const tiles = e.seq.map((d, i) => {
      const tile = addMesh(TILE, Sprites.runes.normal[d], LAYER.enemyRunes, group);
      tile.position.x = (i - (e.len - 1) / 2) * SPACING;
      return tile;
    });
    scene.add(group);
    return { group, tiles };
  }

  function styleOf(e, i, isTarget) {
    if (i >= e.live) return 'scorched';
    if (i < e.progress) return 'done';
    if (isTarget && i === e.progress) return e.cursed[i] ? 'cursedNext' : 'next';
    return e.cursed[i] ? 'cursed' : 'normal';
  }

  // Embers on scorched runes: a burst when it happens, then a smoulder.
  function drawEmbers(e, scale, dt) {
    if (e.live >= e.len || e.doomed || !Round.playing) return;
    e.scorchLeft -= dt;
    const { group, tiles } = e.runes;
    for (let i = e.live; i < e.len; i++) {
      const x = group.position.x + tiles[i].position.x * scale, y = group.position.y;
      if (e.scorchLeft > 0) { if (Math.random() < 0.7) Particles.emit(x, y, e.scorchColors, 2, 2.5, 0.4, -3); }
      else if (Math.random() < 0.06) Particles.emit(x + (Math.random() - 0.5) * 0.4 * scale, y + 0.3 * scale, ['o', 'D'], 1, 0.3, 0.7, 1.2);
    }
  }

  return {
    // Gives a foe a fresh sequence, never the same direction three times in a row.
    assign(e) {
      e.seq = []; e.cursed = []; e.progress = 0; e.live = e.len;
      for (let i = 0; i < e.len; i++) {
        let d;
        do d = DIRS[Math.floor(random() * 4)]; while (i >= 2 && d === e.seq[i - 1] && d === e.seq[i - 2]);
        e.seq.push(d);
        e.cursed.push(random() < e.cursedChance);
      }
      if (ENEMIES[e.type].alwaysCursed && !e.cursed.some(Boolean)) e.cursed[Math.floor(random() * e.len)] = true;
      e.runes = makeTiles(e);
    },

    // The direction to press next.
    needed: e => e.cursed[e.progress] ? OPPOSITE[e.seq[e.progress]] : e.seq[e.progress],

    // Scorch `n` runes at the END of the sequence, never its last live one, so the foe is shorter to
    // finish. Burning from the end never disturbs a sequence you're halfway through, and Casting
    // forgives the burnt runes themselves if they were already being typed.
    scorch(e, n, colors) {
      const burnt = Math.min(n, e.live - e.progress - 1);
      if (burnt <= 0) return false;
      e.live -= burnt;
      e.scorchedAt = run.time;
      e.scorchLeft = 0.7; e.scorchColors = colors;
      return true;
    },

    material: (e, i, isTarget) => Sprites.runes[styleOf(e, i, isTarget)][e.seq[i]],

    remove(e) { scene.remove(e.runes.group); },

    draw(e, isTarget, dt, time) {
      const { group, tiles } = e.runes, scale = isTarget ? 1 : 0.5, bob = isTarget ? Math.abs(Math.sin(time * 4)) * 0.2 : 0;
      group.visible = !e.doomed;
      group.scale.setScalar(scale);
      group.position.set(snap(e.shownX), snap(e.y + Sprites.kinds[e.type].h + 0.25 + 0.55 * scale + bob), 0);
      tiles.forEach((tile, i) => { tile.material = this.material(e, i, isTarget); });
      drawEmbers(e, scale, dt);
    },
  };
})();

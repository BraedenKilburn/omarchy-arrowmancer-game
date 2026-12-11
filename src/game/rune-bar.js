'use strict';
// The big runes on the slab: the target's sequence, with a caret over the one to press next.

const RuneBar = (() => {
  const MAX_RUNES = 10, SPACING = 2.5, Y = -2.0;
  const tiles = [];
  let caret, shakeLeft = 0;

  const slotX = (i, len) => (i - (len - 1) / 2) * SPACING;

  return {
    shake() { shakeLeft = 0.3; },
    reset() { shakeLeft = 0; },
    sparkle(i, len) { Particles.emit(slotX(i, len), Y, ['y', 'W'], 8, 4, 0.35, 0); },

    build() {
      caret = addMesh(new THREE.PlaneGeometry(1.2, 0.6), Sprites.caret, LAYER.caret);
      caret.visible = false;
      const geometry = new THREE.PlaneGeometry(2.2, 2.2);
      for (let i = 0; i < MAX_RUNES; i++) {
        const tile = addMesh(geometry, Sprites.runes.normal.U, LAYER.runeBar);
        tile.visible = false;
        tiles.push(tile);
      }
    },

    draw(dt, time) {
      shakeLeft = Math.max(0, shakeLeft - dt);
      const e = Round.playing ? Enemies.target : null;
      const jiggle = shakeLeft > 0 ? Math.sin(time * 60) * 0.3 : 0, bob = Math.abs(Math.sin(time * 6)) * 0.1;
      tiles.forEach((tile, i) => {
        tile.visible = !!e && i < e.len;
        if (!tile.visible) return;
        tile.material = Runes.material(e, i, true);
        tile.position.set(snap(slotX(i, e.len) + jiggle), snap(Y + (i === e.progress ? 0.2 + bob : 0)), 0);
      });
      caret.visible = !!e && e.progress < e.live;
      if (caret.visible) caret.position.set(snap(slotX(e.progress, e.len) + jiggle), snap(-0.25 + bob), 0);
    },
  };
})();

'use strict';
// Pieces of orc armour tumbling away.

const Debris = (() => {
  let pieces = [];

  return {
    reset() {
      for (const { mesh } of pieces) scene.remove(mesh);
      pieces = [];
    },

    // `kind` is the sprite of the piece: 'helmPiece' or 'shieldPiece'.
    fling(kind, x, y) {
      const mesh = addMesh(Sprites.kinds[kind].geo, Sprites.kinds[kind].mats[0], LAYER.debris);
      mesh.position.set(x, y, 0);
      pieces.push({ mesh, x, y, vx: 3 + random() * 2, vy: 7 + random() * 2, spin: (random() < 0.5 ? -1 : 1) * (6 + random() * 4), life: 1.4 });
    },

    draw(dt) {
      for (const d of pieces) {
        d.vy -= 22 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
        d.mesh.position.set(snap(d.x), snap(d.y), 0);
        d.mesh.rotation.z += d.spin * dt;
        if (d.life <= 0) scene.remove(d.mesh);
      }
      pieces = pieces.filter(d => d.life > 0);
    },
  };
})();

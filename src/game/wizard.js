'use strict';
// The wizard's sprite: casting, flashing when hurt, gone when the tower falls.

const Wizard = (() => {
  const { geo, mats, flash } = Sprites.kinds.wizard;
  let mesh, castLeft = 0, hurtLeft = 0;

  // The white pixel of the staff's orb, where spells come from.
  const rows = ART.wizard[0], orbRow = rows.findIndex(row => row.includes('W'));
  const orb = {
    x: WIZARD_X + (rows[orbRow].indexOf('W') + 0.5 - spriteSize(rows).w / 2) / PX,
    y: (rows.length - orbRow - 0.5) / PX,
  };

  return {
    orb,
    cast() { castLeft = 0.3; },
    hurt() { hurtLeft = 0.7; },
    reset() { castLeft = 0; hurtLeft = 0; },

    build() {
      mesh = addMesh(geo, mats[0], LAYER.wizard);
      mesh.position.set(WIZARD_X, 0, 0);
    },

    draw(dt, time) {
      castLeft = Math.max(0, castLeft - dt); hurtLeft -= dt;
      mesh.material = hurtLeft > 0 && Math.floor(time * 16) % 2 ? flash : mats[castLeft > 0 ? 1 : 0];
      const squash = castLeft > 0.15;
      mesh.scale.set(squash ? 1.1 : 1, squash ? 0.92 : 1, 1);
      mesh.visible = !(Round.state === 'over' && run.hearts <= 0);
      if (run.stun > 0 && Math.random() < 0.3) Particles.emit(orb.x, orb.y, ['D'], 1, 1, 0.6, 3);   // smoke after a fizzle
    },
  };
})();

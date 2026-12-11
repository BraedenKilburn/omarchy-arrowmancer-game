'use strict';
// The painted backdrop and the clouds drifting over it.

const Scenery = (() => {
  const clouds = [];

  return {
    build() {
      addMesh(new THREE.PlaneGeometry(60, 32), Sprites.backdrop, LAYER.backdrop).position.set(0, 4, -0.1);
      const geometry = new THREE.PlaneGeometry(4.4, 1.4);
      for (const [x, y, speed] of [[-4, 6.6, 0.25], [9, 8.2, 0.15], [20, 5.6, 0.2]]) {
        const mesh = addMesh(geometry, Sprites.cloud, LAYER.clouds);
        mesh.position.set(x, y, 0);
        clouds.push({ mesh, speed });
      }
    },

    draw(dt) {
      for (const { mesh, speed } of clouds) {
        mesh.position.x -= speed * dt;
        if (mesh.position.x < -View.halfW - 3) mesh.position.x = View.halfW + 3;
      }
    },
  };
})();

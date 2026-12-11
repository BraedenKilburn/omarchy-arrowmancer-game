'use strict';
// Sparks: one pool of points, the oldest reused first. Colours are keys of Colors.rgb.

const Particles = (() => {
  const MAX = 1600, HIDDEN_Y = -999;
  const position = new Float32Array(MAX * 3).fill(HIDDEN_Y), color = new Float32Array(MAX * 3);
  const velocity = new Float32Array(MAX * 2), life = new Float32Array(MAX), gravity = new Float32Array(MAX);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  const material = new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, depthTest: false });
  let next = 0;

  function spark(x, y, vx, vy, key, seconds, grav) {
    const p = next; next = (next + 1) % MAX;
    position[p * 3] = x; position[p * 3 + 1] = y; position[p * 3 + 2] = 0;
    velocity[p * 2] = vx; velocity[p * 2 + 1] = vy;
    life[p] = seconds * (0.5 + Math.random() * 0.5); gravity[p] = grav;
    const c = Colors.rgb[key];
    color[p * 3] = c.r; color[p * 3 + 1] = c.g; color[p * 3 + 2] = c.b;
  }

  // Sparks flying every way from a point.
  function emit(x, y, keys, count, speed = 5, seconds = 0.6, grav = -9) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      spark(x, y, Math.cos(a) * s, Math.sin(a) * s, keys[i % keys.length], seconds, grav);
    }
  }

  // A fan of sparks spreading evenly from angle `from` through `sweep`, at speeds vx across and vy up.
  function fan(x, y, keys, count, { vx, vy = vx, seconds = 0.5, from = 0, sweep = Math.PI * 2 }) {
    for (let i = 0; i < count; i++) {
      const a = from + i / count * sweep;
      spark(x, y, Math.cos(a) * vx, Math.sin(a) * vy, keys[i % keys.length], seconds, 0);
    }
  }

  return {
    emit, fan,

    // A ring of one colour, about `radius` world units wide.
    ring(x, y, radius, key, count = 36) {
      fan(x, y, [key], count, { vx: radius * 2.2, vy: radius * 1.2, seconds: 0.45 });
    },

    // A ring of rainbow sparks and a white pop where a spell lands.
    impact(x, y) {
      fan(x, y, RAINBOW, 28, { vx: 7 });
      emit(x, y, ['W', 'y'], 14, 3, 0.25, 0);
    },

    // A rainbow lightning line between two points.
    zap(x1, y1, x2, y2, steps = 24) {
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, jag = (i % 2 ? 1 : -1) * Math.random() * 0.6 * Math.sin(t * Math.PI);
        emit(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + jag, [RAINBOW[i % RAINBOW.length], 'W'], 2, 0.4, 0.4, 0);
      }
    },

    build() {
      const points = new THREE.Points(geometry, material);
      points.renderOrder = LAYER.particles; points.frustumCulled = false;
      scene.add(points);
    },

    resized() { material.size = 2 / renderer.getPixelRatio(); },

    draw(dt) {
      for (let p = 0; p < MAX; p++) {
        if (life[p] <= 0) continue;
        life[p] -= dt;
        if (life[p] <= 0) { position[p * 3 + 1] = HIDDEN_Y; continue; }
        velocity[p * 2 + 1] += gravity[p] * dt;
        position[p * 3] += velocity[p * 2] * dt;
        position[p * 3 + 1] += velocity[p * 2 + 1] * dt;
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
  };
})();

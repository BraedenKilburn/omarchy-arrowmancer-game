'use strict';
// The three.js renderer, scene, camera and lights.

// Without WebGL nothing can draw, so say so in the window rather than show a title screen that never starts.
const renderer = (() => {
  try {
    return new THREE.WebGLRenderer({ antialias: true });
  } catch (error) {
    for (const screen of document.querySelectorAll('.screen, #hud')) screen.remove();
    document.body.insertAdjacentHTML('beforeend', '<div class="screen show"><div><h1>NO 3D</h1><p>This game needs WebGL, and the browser could not start it on this computer.</p><p class="dim"></p></div></div>');
    document.querySelector('.screen .dim').textContent = error.message;
    throw error;
  }
})();
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);

// Everything here is flat, unlit pixel art, so the scene has no lights, fog or shadows.
const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTE.background);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);

// Screen shake in world units, fading over as many seconds. Set `amount` outright for a big moment,
// or use atLeast() so a small knock never cuts a bigger one short.
const Shake = {
  amount: 0,
  atLeast(amount) { this.amount = Math.max(this.amount, amount); },
};

function renderStage(dt) {
  Shake.amount = Math.max(0, Shake.amount - dt);
  const x = (Math.random() - 0.5) * Shake.amount, y = (Math.random() - 0.5) * Shake.amount;
  camera.position.x += x;
  camera.position.y += y;
  renderer.render(scene, camera);
  camera.position.x -= x;
  camera.position.y -= y;
}

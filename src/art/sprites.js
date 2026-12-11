'use strict';
// Every material and shared geometry, made once at start-up. Each textured material remembers how it
// was painted, so a theme change repaints them all in place.

const Sprites = (() => {
  const painted = [];      // { material, paint }

  // A material whose texture comes from `paint()`, now and after every theme change.
  function paintedMaterial(paint, options = { transparent: true, alphaTest: 0.5 }) {
    const material = new THREE.MeshBasicMaterial({ map: paint(), depthTest: false, depthWrite: false, ...options });
    painted.push({ material, paint });
    return material;
  }

  function repaint() {
    for (const { material, paint } of painted) {
      material.map.dispose();
      material.map = paint();
      material.needsUpdate = true;
    }
  }

  // A creature or prop: geometry standing on its feet, w × h world units, a material for each
  // animation frame, and a white one to flash when hit.
  function makeKind(frames) {
    const size = spriteSize(frames[0]), w = size.w / PX, h = size.h / PX;
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h / 2, 0);
    return { geo, w, h, mats: frames.map(rows => paintedMaterial(() => spriteTexture(rows))), flash: paintedMaterial(() => spriteTexture(frames[0], true)) };
  }

  const mapValues = (object, fn) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, fn(value, key)]));
  const perDirection = fn => Object.fromEntries(DIRS.map(d => [d, fn(d)]));

  return {
    repaint,
    kinds: mapValues(ART, makeKind),                                                                              // [sprite name]
    runes: mapValues(Colors.runeStyles, style => perDirection(d => paintedMaterial(() => runeTexture(d, style())))),   // [style][direction]
    stars: Object.fromEntries(RAINBOW.map(key => [key, SHAPES.star.map(shape => {                                  // [colour][twinkle frame]
      const rows = shape.map(row => row.replace(/X/g, key));
      return paintedMaterial(() => spriteTexture(rows));
    })])),
    caret: paintedMaterial(() => spriteTexture(SHAPES.caret)),
    cloud: paintedMaterial(cloudTexture),
    backdrop: paintedMaterial(backdropTexture, {}),
  };
})();

// A mesh added to the scene. Layers draw from low to high: nothing here uses depth.
const LAYER = { backdrop: 0, clouds: 1, dragon: 4, enemies: 5, wizard: 6, debris: 6, enemyRunes: 10, runeBar: 12, caret: 13, hud: 15, hudFill: 16, bolts: 18, particles: 20 };
function addMesh(geometry, material, layer, parent = scene) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = layer;
  parent.add(mesh);
  return mesh;
}

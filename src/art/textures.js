'use strict';
// Pixel art → textures, one texel per sprite pixel.

const PX = 10;                         // render pixels per world unit: one sprite pixel is one screen pixel
const snap = v => Math.round(v * PX) / PX;   // to the nearest whole pixel

function canvas2d(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  return canvas.getContext('2d');
}

function canvasTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// The texture size of a sprite, padded to even so sprites sit on whole pixels.
function spriteSize(rows) {
  const w = Math.max(...rows.map(r => r.length));
  return { w: w + w % 2, h: rows.length + rows.length % 2 };
}

// `flash` draws the whole sprite white, for the moment it is hit.
const spriteTexture = (rows, flash) => canvasTexture(spriteCanvas(rows, flash));
function spriteCanvas(rows, flash = false, colors = Colors.hex) {
  const { w, h } = spriteSize(rows), g = canvas2d(w, h);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.' || ch === ' ') return;
    g.fillStyle = flash ? Colors.hex.W : (colors[ch] ?? '#ff00ff');
    g.fillRect(x, y + (h - rows.length), 1, 1);
  }));
  return g.canvas;
}

function runeTexture(dir, { border, fill, arrow, jagged = false, burnt = false }) {
  const g = canvas2d(11, 11), { k, o, y: yellow } = Colors.hex;
  g.fillStyle = border; g.fillRect(0, 0, 11, 11);
  if (jagged) {
    g.fillStyle = k;
    for (let i = 0; i < 11; i += 2) { g.fillRect(i, 0, 1, 1); g.fillRect(i, 10, 1, 1); g.fillRect(0, i, 1, 1); g.fillRect(10, i, 1, 1); }
  }
  g.clearRect(0, 0, 1, 1); g.clearRect(10, 0, 1, 1); g.clearRect(0, 10, 1, 1); g.clearRect(10, 10, 1, 1);
  g.fillStyle = fill; g.fillRect(1, 1, 9, 9);
  g.fillStyle = arrow;
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    if (SHAPES.upArrow[y][x] !== '#') continue;
    const [px, py] = dir === 'U' ? [x, y] : dir === 'R' ? [6 - y, x] : dir === 'D' ? [6 - x, 6 - y] : [y, 6 - x];
    g.fillRect(2 + px, 2 + py, 1, 1);
  }
  if (burnt) {
    // Soot cracks through the tile and glowing embers along them.
    const dots = (color, points) => { g.fillStyle = color; for (const [x, y] of points) g.fillRect(x, y, 1, 1); };
    dots(k, [[1, 2], [2, 3], [3, 3], [4, 4], [5, 5], [6, 5], [7, 6], [8, 7], [9, 7], [6, 1], [6, 2], [5, 3], [2, 8], [3, 7], [4, 7]]);
    dots(o, [[3, 4], [7, 5], [8, 8], [2, 7], [6, 3]]);
    dots(yellow, [[5, 4], [9, 8]]);
    g.clearRect(10, 1, 1, 2); g.clearRect(1, 9, 1, 1);   // a chipped corner or two
  }
  return canvasTexture(g.canvas);
}

function cloudTexture() {
  const g = canvas2d(44, 14);
  g.fillStyle = PALETTE.mode === 'dark' ? mix(PALETTE.muted, PALETTE.foreground, 0.12) : mix('#ffffff', PALETTE.background, 0.2);
  for (const [x, y, r] of [[10, 9, 5], [19, 6, 6], [29, 8, 5], [36, 10, 4], [22, 10, 5]]) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && y + j < 14) g.fillRect(x + i, y + j, 1, 1);
  }
  return canvasTexture(g.canvas);
}

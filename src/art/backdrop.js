'use strict';
// The whole backdrop — sky, moon or sun, mountains, pines, the wizard's tower, the ground and the rune
// slab — painted once into one texture, one texel per render pixel. Painted back to front.

const backdropTexture = (() => {
  const W = 600, H = 320, GROUND = 200, MIDDLE = W / 2;
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];   // dithering
  const black = '#000000', white = '#ffffff';

  // A canvas to set pixels on. Its own random numbers give the same scenery every time, and leave
  // the round's alone.
  function makePainter() {
    const g = canvas2d(W, H), image = g.createImageData(W, H), data = image.data;
    let seed = 7;
    const set = (x, y, hex) => {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = (y * W + x) * 4, v = parseInt(hex.slice(1), 16);
      data[i] = v >> 16; data[i + 1] = (v >> 8) & 255; data[i + 2] = v & 255; data[i + 3] = 255;
    };
    return {
      dark: PALETTE.mode === 'dark',
      set,
      rect: (x, y, w, h, hex) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, hex); },
      rng: () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; },
      finish: () => { g.putImageData(image, 0, 0); return canvasTexture(g.canvas); },
    };
  }

  const skyTop = dark => dark ? mix(PALETTE.background, black, 0.35) : mix(PALETTE.background, PALETTE.blue, 0.35);

  function paintSky({ dark, set, rng }) {
    const top = skyTop(dark), horizon = dark ? mix(PALETTE.background, PALETTE.magenta, 0.25) : mix(PALETTE.background, white, 0.4);
    const bands = Array.from({ length: 7 }, (_, i) => mix(top, horizon, i / 6));
    for (let y = 0; y < GROUND; y++) {
      const f = Math.max(0, (y - 50) / (GROUND - 50)) * 6, i = Math.min(5, Math.floor(f)), frac = f - i;
      for (let x = 0; x < W; x++) set(x, y, frac * 16 > BAYER[y % 4][x % 4] ? bands[i + 1] : bands[i]);
    }
    if (!dark) return;
    for (let s = 0; s < 160; s++) {
      const x = rng() * W, y = 104 + rng() * 60, c = rng() < 0.3 ? Colors.hex.y : Colors.hex.W;
      set(x, y, c);
      if (rng() < 0.12) { set(x - 1, y, c); set(x + 1, y, c); set(x, y - 1, c); set(x, y + 1, c); }
    }
  }

  function paintMoonOrSun({ dark, set }) {
    const cx = 380, cy = 122, radius = 11, halo = radius + 4;
    const body = dark ? mix(PALETTE.yellow, white, 0.6) : PALETTE.yellow, glow = mix(PALETTE.yellow, skyTop(dark), 0.5);
    for (let y = -halo; y <= halo; y++) for (let x = -halo; x <= halo; x++) {
      const d = Math.hypot(x, y);
      if (d <= radius) set(cx + x, cy + y, body);
      else if (d <= halo && !dark && (x + y) % 2 === 0) set(cx + x, cy + y, glow);
    }
    if (!dark) return;
    const crater = mix(PALETTE.yellow, PALETTE.muted, 0.55);
    for (const [ox, oy, r] of [[-4, -3, 3], [5, 4, 2], [2, -7, 1.5], [-6, 6, 2]]) {
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x, y) <= r) set(cx + ox + x, cy + oy + y, crater);
    }
  }

  function paintMountains({ dark, set }) {
    const far = dark ? mix(PALETTE.background, PALETTE.muted, 0.6) : mix(PALETTE.background, PALETTE.blue, 0.3);
    const snow = dark ? mix(PALETTE.muted, white, 0.25) : mix(PALETTE.background, white, 0.7);
    for (let x = 0; x < W; x++) {
      const h = 138 + 20 * Math.sin(x * 0.021) + 11 * Math.sin(x * 0.057 + 1) + 5 * Math.sin(x * 0.13);
      for (let y = Math.round(h); y < GROUND; y++) set(x, y, y < h + 3 && h < 128 ? snow : far);
    }
    const near = dark ? mix(PALETTE.background, PALETTE.green, 0.25) : mix(PALETTE.background, PALETTE.green, 0.45);
    for (let x = 0; x < W; x++) {
      const h = 176 + 7 * Math.sin(x * 0.03 + 2) + 4 * Math.sin(x * 0.09);
      for (let y = Math.round(h); y < GROUND; y++) set(x, y, near);
    }
  }

  // Pines, thick on the right where the horde comes from.
  function paintForest({ dark, rect, rng }) {
    const pine = dark ? mix(PALETTE.green, black, 0.62) : mix(PALETTE.green, black, 0.4), trunk = mix(PALETTE.orange, black, 0.7);
    const tree = (x, height) => {
      for (let j = 0; j < height; j++) {
        const half = Math.max(0, Math.floor(j / 2.6) - (j % 5 === 0 ? 1 : 0));
        rect(x - half, GROUND - height + j, half * 2 + 1, 1, pine);
      }
      rect(x - 1, GROUND - 3, 3, 3, trunk);
    };
    for (let x = 330; x < W; x += 7 + Math.floor(rng() * 10)) tree(x, 14 + Math.floor(rng() * 16));
    for (let x = 4; x < 150; x += 12 + Math.floor(rng() * 14)) tree(x, 10 + Math.floor(rng() * 10));
  }

  function paintTower({ dark, set, rect }) {
    const { k, a, A, r, y: lamp } = Colors.hex;
    const left = MIDDLE + Math.round(WIZARD_X * PX) - 22, width = 30, top = 146;
    const stone = dark ? mix(PALETTE.muted, PALETTE.background, 0.15) : mix(PALETTE.muted, white, 0.35);
    const mortar = mix(PALETTE.muted, black, 0.45);
    // Walls
    rect(left - 1, top, width + 2, GROUND - top, k);
    for (let y = top + 1; y < GROUND; y++) for (let x = left; x < left + width; x++) {
      const row = Math.floor((y - top) / 5), joint = (x - left + (row % 2) * 4) % 8 === 0;
      set(x, y, (y - top) % 5 === 0 || joint ? mortar : stone);
    }
    // Battlements
    for (let i = 0; i < 4; i++) {
      rect(left - 2 + i * 9, top - 5, 6, 5, k);
      rect(left - 1 + i * 9, top - 4, 4, 4, stone);
    }
    // Roof
    for (let j = 0; j < 36; j++) {
      const half = Math.floor((j / 36) * 19);
      rect(left + 15 - half - 1, top - 42 + j, half * 2 + 2, 1, k);
      if (j > 0) rect(left + 15 - half, top - 42 + j, half * 2, 1, j % 6 < 3 ? a : A);
    }
    // Flag
    rect(left + 14, top - 50, 2, 9, k);
    rect(left + 16, top - 50, 7, 5, r);
    // Window
    rect(left + 10, top + 14, 10, 14, k);
    rect(left + 11, top + 15, 8, 12, lamp);
    rect(left + 14, top + 15, 2, 12, k);
    rect(left + 11, top + 20, 8, 1, k);
  }

  // Grass, then dirt with stones.
  function paintGround({ set, rect, rng }) {
    const { g, G } = Colors.hex;
    const dirt = mix(PALETTE.orange, black, 0.62), darkDirt = mix(PALETTE.orange, black, 0.72);
    for (let y = GROUND; y < H; y++) for (let x = 0; x < W; x++) {
      const depth = y - GROUND;
      set(x, y, depth < 3 ? g : depth === 3 ? G : (BAYER[y % 4][x % 4] < 4 + (depth > 40 ? 6 : 0) ? darkDirt : dirt));
    }
    const pebble = mix(PALETTE.muted, black, 0.25), pebbleLight = mix(PALETTE.muted, white, 0.1);
    for (let s = 0; s < 260; s++) {
      const x = rng() * W, y = GROUND + 6 + rng() * 110, w = 2 + Math.floor(rng() * 3);
      rect(x, y, w, 2, pebble);
      rect(x, y, w - 1, 1, pebbleLight);
    }
    for (let s = 0; s < 220; s++) {
      const x = rng() * W, h = 1 + Math.floor(rng() * 3);
      rect(x, GROUND - h, 1, h, rng() < 0.5 ? g : G);
    }
  }

  // The slab the big runes sit on.
  function paintRuneSlab({ rect }) {
    rect(MIDDLE - 108, GROUND + 6, 216, 28, Colors.hex.k);
    rect(MIDDLE - 107, GROUND + 7, 214, 26, mix(PALETTE.muted, black, 0.6));
    rect(MIDDLE - 107, GROUND + 7, 214, 1, mix(PALETTE.muted, black, 0.35));
    for (const x of [MIDDLE - 104, MIDDLE + 101]) rect(x, GROUND + 18, 3, 3, Colors.hex.a);
  }

  return () => {
    const painter = makePainter();
    paintSky(painter);
    paintMoonOrSun(painter);
    paintMountains(painter);
    paintForest(painter);
    paintTower(painter);
    paintGround(painter);
    paintRuneSlab(painter);
    return painter.finish();
  };
})();

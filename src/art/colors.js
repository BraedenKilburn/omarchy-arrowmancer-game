'use strict';
// The sprite colours, all mixed from PALETTE. Keys are the characters used in art/pixel-art.js.

const css = color => '#' + color.getHexString();
const mix = (a, b, t) => css(new THREE.Color(a).lerp(new THREE.Color(b), t));

const RAINBOW = ['r', 'o', 'y', 'g', 'c', 'b', 'm'];

const Colors = (() => {
  const black = '#000000', white = '#ffffff';
  const hex = {}, rgb = {};

  // Called once here and again whenever the theme changes.
  function refresh() {
    Object.assign(hex, {
      k: mix(PALETTE.background, black, 0.94), W: mix(white, PALETTE.foreground, 0.08), w: mix(white, PALETTE.yellow, 0.2),
      a: PALETTE.accent, A: mix(PALETTE.accent, black, 0.45), g: PALETTE.green, G: mix(PALETTE.green, black, 0.45),
      r: PALETTE.red, R: mix(PALETTE.red, black, 0.45), y: PALETTE.yellow, o: PALETTE.orange,
      m: PALETTE.magenta, M: mix(PALETTE.magenta, black, 0.45), c: PALETTE.cyan, b: PALETTE.blue,
      s: mix(PALETTE.orange, white, 0.5), n: mix(PALETTE.orange, black, 0.55),
      d: mix(PALETTE.muted, white, 0.2), D: mix(PALETTE.muted, black, 0.3), e: PALETTE.yellow,
    });
    for (const [key, value] of Object.entries(hex)) (rgb[key] ??= new THREE.Color()).set(value);
  }

  // How a rune tile looks in each state (see Runes.styleOf). The next rune to press is brighter with a
  // white frame; cursed runes are solid red with a dark arrow and a jagged border, so the two never
  // rely on colour alone.
  const runeStyles = {
    normal: () => ({ border: hex.a, fill: mix(PALETTE.accent, black, 0.78), arrow: hex.W }),
    next: () => ({ border: hex.W, fill: mix(PALETTE.accent, black, 0.3), arrow: hex.W }),
    cursed: () => ({ border: hex.r, fill: hex.r, arrow: hex.k, jagged: true }),
    cursedNext: () => ({ border: hex.W, fill: hex.r, arrow: hex.k, jagged: true }),
    done: () => ({ border: hex.D, fill: mix(PALETTE.muted, black, 0.65), arrow: hex.D }),
    scorched: () => ({ border: mix(PALETTE.orange, black, 0.55), fill: mix(PALETTE.orange, black, 0.88), arrow: mix(PALETTE.orange, black, 0.4), burnt: true }),
  };

  refresh();
  return { hex, rgb, runeStyles, refresh };   // hex: '#rrggbb' strings; rgb: the same as THREE.Color
})();

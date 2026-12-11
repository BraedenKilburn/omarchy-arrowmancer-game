'use strict';
// PALETTE is the desktop's theme. It is one object for the life of the page, updated in place when
// the theme changes, so read colours from it when you need them rather than keeping copies.

const PALETTE = { ...FALLBACK_PALETTE };

// Takes the valid colours out of `next`; returns whether anything changed.
function updatePalette(next) {
  if (!next || typeof next !== 'object') return false;
  let changed = false;
  for (const key of Object.keys(PALETTE)) {
    const value = next[key];
    const valid = key === 'mode' ? value === 'light' || value === 'dark' : /^#[0-9a-f]{6}$/i.test(value ?? '');
    if (valid && PALETTE[key] !== value) { PALETTE[key] = value; changed = true; }
  }
  // The stylesheet reads the same colours as --background, --accent and so on.
  for (const [key, value] of Object.entries(PALETTE)) document.documentElement.style.setProperty(`--${key}`, value);
  return changed;
}

// On the website there is no desktop theme to follow, so follow the browser's light or dark preference.
const prefersLight = matchMedia('(prefers-color-scheme: light)');
const websitePalette = () => prefersLight.matches ? LIGHT_PALETTE : FALLBACK_PALETTE;

{
  let launched = {};
  try { launched = JSON.parse(launchParam('palette') ?? '{}') ?? {}; } catch {}
  updatePalette(ON_WEBSITE ? websitePalette() : launched);
}

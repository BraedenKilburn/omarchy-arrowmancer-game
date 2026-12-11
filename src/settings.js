'use strict';
// What the frame needs to know about this game.

const NAME = 'arrowmancer';               // namespaces saved data: changing it orphans best scores
const BEST_IS = 'higher';                 // 'lower' for times and move counts: then only a won round can set it
const formatScore = value => Math.floor(value).toLocaleString();
const KEY_REPEAT = false;                 // true: a held move key repeats, for cursors on boards and cards

// Stand-in colours for when Game Vibes doesn't hand the game the desktop's theme. The light ones are for
// visitors to the website whose browser prefers light. Leave them, and take every colour in the game from
// PALETTE (see frame/theme.js).
const FALLBACK_PALETTE = {
  mode: 'dark',
  background: '#1a1b26', foreground: '#a9b1d6', accent: '#7aa2f7', muted: '#414868',
  red: '#f7768e', green: '#9ece6a', yellow: '#e0af68', blue: '#7aa2f7', magenta: '#ad8ee6', cyan: '#449dab', orange: '#eb927b',
};
const LIGHT_PALETTE = {
  mode: 'light',
  background: '#eff1f5', foreground: '#4c4f69', accent: '#1e66f5', muted: '#acb0be',
  red: '#d20f39', green: '#40a02b', yellow: '#df8e1d', blue: '#1e66f5', magenta: '#ea76cb', cyan: '#179299', orange: '#fe640b',
};

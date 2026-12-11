'use strict';
// What the frame needs to know about this game.

const NAME = 'arrowmancer';               // namespaces saved data: changing it orphans best scores
const BEST_IS = 'higher';                 // 'lower' for times and move counts: then only a won round can set it
const formatScore = value => Math.floor(value).toLocaleString();
const KEY_REPEAT = false;                 // true: a held move key repeats, for cursors on boards and cards

// Stand-in colours for when Game Vibes doesn't hand the game the desktop's theme. Leave them, and
// take every colour in the game from PALETTE (see frame/theme.js).
const FALLBACK_PALETTE = {
  mode: 'dark',
  background: '#1a1b26', foreground: '#a9b1d6', accent: '#7aa2f7', muted: '#414868',
  red: '#f7768e', green: '#9ece6a', yellow: '#e0af68', blue: '#7aa2f7', magenta: '#ad8ee6', cyan: '#449dab', orange: '#eb927b',
};

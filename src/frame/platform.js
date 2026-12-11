'use strict';
// The page around the game: elements, launch parameters, saved data and seeded randomness.

const $ = id => document.getElementById(id);

// omarchy-games-vibes-launch opens the game as index.html#palette=<the current theme as JSON>, and
// `omarchy agent look page --theme` does the same for another theme. #seed=1 replays the same round.
function launchParam(name) {
  return new URLSearchParams(location.hash.slice(1)).get(name);
}

// Whether this is the website, rather than Game Vibes or a file opened by hand. Game Vibes Studio serves
// games over http too, but always with a palette.
const ON_WEBSITE = /^https?:$/.test(location.protocol) && launchParam('palette') === null;

// Saved data. Storage can fail or hold junk; the game must still run.
const saved = (() => {
  const path = key => `omarchy-game:${NAME}:${key}`;
  return {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(path(key))) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(path(key), JSON.stringify(value)); } catch {} },
    remove(key) { try { localStorage.removeItem(path(key)); } catch {} },
  };
})();

// Seeded randomness, so #seed=1 plays the same round on every run. Rules use random(); effects that
// change nothing in the round use Math.random(), so they can't disturb the sequence.
const FIXED_SEED = launchParam('seed') !== null;
const random = (() => {
  let seed = Number(launchParam('seed') ?? Date.now()) >>> 0;
  const next = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.reseed = value => { seed = value >>> 0; };
  return next;
})();

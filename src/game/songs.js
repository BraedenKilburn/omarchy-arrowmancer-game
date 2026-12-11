'use strict';
// The songs, written as text; music.js plays them. Every line is a bar, and every song loops.
//   chords    one a bar, from CHORDS           melody    eighth notes: - holds the note before, . is a rest
//   bpm       beats a minute                   arpeggio  which of the chord's four notes, in turn, a sixteenth each
//   bass      sixteenths of every bar: x plays the chord's bass note, o the same an octave up
//   kick, snare   sixteenths too: x plays
// Keep the melodies to C, D, E, G and A, the notes of NOTES (config.js), and the chords close to them: the
// player's runes are heard over every song, and these always fit.

const CHORDS = {
  Am: { bass: 'A2', notes: ['A3', 'C4', 'E4', 'A4'] },
  C: { bass: 'C3', notes: ['G3', 'C4', 'E4', 'G4'] },
  Dm: { bass: 'D3', notes: ['A3', 'D4', 'F4', 'A4'] },
  Em: { bass: 'E2', notes: ['G3', 'D4', 'E4', 'G4'] },
  F: { bass: 'F2', notes: ['A3', 'C4', 'F4', 'A4'] },
  G: { bass: 'G2', notes: ['G3', 'C4', 'D4', 'G4'] },
};

const SONGS = {
  // The title's, and the first waves'.
  theme: {
    name: 'Arrowmancer', bpm: 112,
    chords: 'Am F C G  Am F Dm G',
    bass: 'x..x..x.x..x..x.', kick: 'x.......x.x.....', snare: '....x.......x..x',
    arpeggio: [0, 1, 2, 3, 2, 1, 2, 3],
    melody: `
      E5 -  D5 C5 A4 -  -  .
      C5 -  D5 C5 A4 -  G4 -
      G4 -  A4 C5 E5 -  -  .
      D5 -  -  C5 D5 -  -  .
      E5 -  G5 E5 D5 -  C5 -
      A4 -  C5 D5 E5 -  D5 C5
      D5 -  E5 D5 A4 -  C5 -
      D5 -  C5 A4 G4 -  -  .`,
  },

  // Galloping, for the waves after a dragon.
  march: {
    name: 'The Night March', bpm: 124,
    chords: 'Dm Am C G  Dm Am F G  F G Am Am  F G Dm Dm',
    bass: 'x.xxx.xxx.xxx.oo', kick: 'x...x...x...x.x.', snare: '....x..x....x.xx',
    arpeggio: [0, 2, 1, 2, 3, 2, 1, 2],
    melody: `
      D5 -  -  A4 D5 -  E5 -
      C5 -  A4 -  -  -  .  .
      G4 -  A4 C5 E5 -  D5 C5
      D5 -  -  -  .  .  A4 C5
      D5 -  -  A4 D5 -  E5 -
      G5 -  E5 -  C5 -  A4 -
      A4 -  C5 -  D5 -  C5 -
      D5 -  -  -  -  -  .  .
      A5 -  -  G5 A5 -  -  .
      G5 -  -  E5 D5 -  -  .
      E5 -  G5 -  E5 -  D5 C5
      A4 -  -  -  .  .  C5 D5
      A5 -  -  G5 A5 -  C6 -
      G5 -  -  E5 D5 -  E5 -
      D5 -  C5 A4 C5 -  D5 -
      D5 -  -  -  .  .  .  .`,
  },

  // Fast and restless, for the dragons.
  dragon: {
    name: 'Dragonfire', bpm: 140,
    chords: 'Am Am F G  Am Am Dm Em  F G Am Am  F G Em Em',
    bass: 'x.xo..x.x.xo.xo.', kick: 'x..x..x...x.x...', snare: '....x.......x.x.',
    arpeggio: [3, 1, 2, 0, 3, 2, 1, 2],
    melody: `
      A4 -  -  A4 C5 -  D5 -
      E5 -  -  -  D5 C5 A4 -
      C5 -  -  C5 D5 -  E5 -
      G5 -  -  -  E5 D5 E5 -
      A5 -  -  A5 G5 -  E5 -
      A5 -  G5 E5 D5 -  C5 -
      D5 -  E5 D5 C5 -  A4 -
      E5 -  -  -  -  -  -  .
      A5 -  G5 -  A5 -  C6 -
      G5 -  E5 -  D5 -  E5 -
      C5 D5 E5 -  A4 C5 D5 -
      E5 -  -  -  A5 -  -  .
      A5 -  G5 -  A5 -  C6 -
      D6 -  C6 -  G5 -  E5 -
      G5 -  E5 D5 G4 -  A4 -
      E5 -  -  -  -  -  -  .`,
  },
};

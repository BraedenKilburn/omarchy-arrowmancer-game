'use strict';
// Plays the songs (songs.js), synthesized live. On the title and end screens it's the theme, with everybody
// playing. In a run the song goes with the wave, and gains a layer as the combo passes each mark in LAYERS;
// it falls back to the first when the combo is lost.

const Music = (() => {
  const AHEAD = 0.15;                                     // notes are handed to the browser this long before they sound: longer than a slow frame
  const VOLUME = 1.5, PAUSED = 0.8;                       // of the whole, while playing and while paused: under the sound effects
  const MUFFLED = 450, OPEN = 9000;                       // Hz let through, while paused and while playing
  const REST = 1.2;                                       // seconds of quiet between the end of a run and the theme

  const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pitch = ([letter, octave]) => 440 * 2 ** ((SEMITONES[letter] - 9) / 12 + Number(octave) - 4);

  const words = text => text.trim().split(/\s+/);
  const songs = Object.fromEntries(Object.entries(SONGS).map(([id, song]) =>
    [id, { ...song, beat: 60 / song.bpm / 4, chords: words(song.chords).map(name => CHORDS[name]), melody: words(song.melody) }]));   // beat: seconds in a sixteenth

  // `from` is the combo a layer joins at; play(song, bar, i, at, out) plays sixteenth i of a bar, at time `at`.
  const LAYERS = [
    { from: 0, play({ bass, chords, beat }, bar, i, at, out) {
      const chord = chords[bar];
      if (bass[i] !== '.') note(out, at, pitch(chord.bass) * (bass[i] === 'o' ? 2 : 1), 0.26, 'square', 0.05);
      if (i === 0) for (const name of chord.notes.slice(0, 3)) note(out, at, pitch(name), beat * 16, 'triangle', 0.035, 0.12);
    } },
    { from: 5, play({ kick }, bar, i, at, out) {
      if (kick[i] === 'x') note(out, at, 150, 0.16, 'sine', 0.22, 0.003, 45);
      if (i % 4 === 2) hiss(out, at, 0.05, 0.05, 7000);
    } },
    { from: 10, play({ chords, arpeggio }, bar, i, at, out) {
      note(out, at, pitch(chords[bar].notes[arpeggio[i % arpeggio.length]]), 0.16, 'square', 0.032);
    } },
    { from: 20, play({ snare }, bar, i, at, out) {
      if (snare[i] === 'x') hiss(out, at, 0.14, 0.09, 1500);
      if (i % 4 !== 2) hiss(out, at, 0.03, 0.02, 8000);   // between the hats of the layer before
    } },
    { from: 30, play({ melody, beat }, bar, i, at, out) {
      const eighth = bar * 8 + i / 2, name = melody[eighth];
      if (i % 2 || name === '-' || name === '.') return;
      let held = 1;
      while (melody[eighth + held] === '-') held++;
      note(out, at, pitch(name), held * beat * 2 + 0.08, 'sawtooth', 0.065, 0.015);
    } },
  ];

  let player = null;                                      // of the song being played
  let hissing = null;                                     // a second of noise

  // A gain that rises to `volume` over `attack` seconds and has died away after `seconds`.
  function envelope(out, at, seconds, volume, attack) {
    const gain = out.context.createGain();
    gain.gain.value = 0;                                  // a new gain is wide open until `at`, which lets a click through
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    gain.connect(out);
    return gain;
  }

  function note(out, at, freq, seconds, type, volume, attack = 0.005, slideTo = freq) {
    const osc = out.context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slideTo !== freq) osc.frequency.exponentialRampToValueAtTime(slideTo, at + seconds);
    osc.connect(envelope(out, at, seconds, volume, attack));
    osc.start(at);
    osc.stop(at + seconds);
  }

  // Hats and snares: noise above `lowest` Hz.
  function hiss(out, at, seconds, volume, lowest) {
    const { context } = out, source = context.createBufferSource(), filter = context.createBiquadFilter();
    if (!hissing) {
      hissing = new AudioBuffer({ length: context.sampleRate, sampleRate: context.sampleRate });
      const data = hissing.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    source.buffer = hissing;
    filter.type = 'highpass';
    filter.frequency.value = lowest;
    source.connect(filter).connect(envelope(out, at, seconds, volume, 0.002));
    source.start(at, Math.random() * 0.5, seconds);
  }

  // Plays `song` from the top, `wait` seconds from now, into `output`. Each layer has a gain of its own, and all
  // go through one filter. A song that follows another gets a new player, so the old one's last notes fade with it.
  function makePlayer(output, song, wait) {
    const { context } = output, filter = context.createBiquadFilter(), volume = context.createGain();
    const goals = new Map();                              // where each setting is heading
    let step = 0, nextAt = context.currentTime + wait;    // the next sixteenth of the song, and when it sounds
    filter.type = 'lowpass';
    filter.frequency.value = OPEN;
    volume.gain.value = 0;
    filter.connect(volume).connect(output);
    const layers = LAYERS.map(({ from, play }) => {
      const out = context.createGain();
      out.gain.value = 0;
      out.connect(filter);
      return { from, play, out };
    });

    // Moves a setting smoothly, most of the way in `seconds`.
    function glide(param, goal, seconds) {
      if (goals.get(param) === goal) return;
      goals.set(param, goal);
      param.setTargetAtTime(goal, context.currentTime, seconds);
    }

    function playStep(combo) {
      const bar = Math.floor(step / 16), i = step % 16;
      for (const { from, play, out } of layers) {
        if (i % 4 === 0 && combo >= from) glide(out.gain, 1, 0.01);   // layers join on a beat
        if (goals.get(out.gain) === 1) play(song, bar, i, nextAt, out);
      }
      step = (step + 1) % (song.chords.length * 16);
      nextAt += song.beat;
    }

    return {
      output, song,
      stop() { glide(volume.gain, 0, 0.2); },
      play(combo, muffled) {
        const now = context.currentTime;
        glide(volume.gain, muffled ? PAUSED : VOLUME, 0.05);
        glide(filter.frequency, muffled ? MUFFLED : OPEN, 0.08);
        for (const { from, out } of layers) if (combo < from) glide(out.gain, 0, 0.08);
        if (nextAt < now) {                               // the window was hidden, or the sound was off: pick up in time
          const missed = Math.ceil((now - nextAt) / song.beat);
          step = (step + missed) % (song.chords.length * 16);
          nextAt += missed * song.beat;
        }
        while (nextAt < now + AHEAD) playStep(combo);
      },
    };
  }

  // A run starts with the theme. After each dragon the march and the theme take turns.
  const songOfWave = n => n % DRAGON_EVERY === 0 ? songs.dragon : Math.floor(n / DRAGON_EVERY) % 2 ? songs.march : songs.theme;

  return {
    // Every screen frame, on every screen: it goes on, muffled, while the game is paused.
    draw() {
      const output = Sound.music;
      if (!output) return;                                // muted, or the browser allows no sound before a key press
      const inRun = Round.playing || Round.paused, song = inRun ? songOfWave(run.wave) : songs.theme;
      if (player?.output !== output || player.song !== song || player.inRun !== inRun) {
        const runEnded = player?.inRun && !inRun;
        player?.stop();
        player = Object.assign(makePlayer(output, song, runEnded ? REST : 0.1), { inRun });
      }
      player.play(inRun ? run.combo : Infinity, Round.paused);
    },
  };
})();

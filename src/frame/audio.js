'use strict';
// Sound, synthesized so the game needs no audio files. Browsers allow it only after a key press or
// click, so input.js calls Sound.unlock() on each one.

const Sound = (() => {
  let context = null, muted = saved.get('muted', false);
  const ready = () => !muted && context?.state === 'running';

  // A gain that falls from `volume` to silence over `seconds`, connected to the speakers.
  function fadeOut(volume, seconds) {
    const t = context.currentTime, gain = context.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    gain.connect(context.destination);
    return gain;
  }

  return {
    unlock() { try { context ??= new AudioContext(); context.resume(); } catch {} },
    toggleMute() { muted = !muted; saved.set('muted', muted); },

    tone(freq = 440, seconds = 0.1, type = 'square', slideTo = freq, volume = 0.15) {
      if (!ready()) return;
      const t = context.currentTime, osc = context.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + seconds);
      osc.connect(fadeOut(volume, seconds));
      osc.start(t);
      osc.stop(t + seconds);
    },

    // Noise for knocks, thuds, explosions and mechanical clicks: lower `tone` sounds duller.
    noise(seconds = 0.15, volume = 0.2, tone = 2000) {
      if (!ready()) return;
      const t = context.currentTime, buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = context.createBufferSource(), filter = context.createBiquadFilter();
      source.buffer = buffer;
      filter.type = 'lowpass';
      filter.frequency.value = tone;
      source.connect(filter).connect(fadeOut(volume, seconds));
      source.start(t);
    },

    // A run of notes, `gap` milliseconds apart.
    fanfare(notes, gap = 90, type = 'square') {
      notes.forEach((freq, i) => setTimeout(() => Sound.tone(freq, 0.16, type, freq, 0.08), i * gap));
    },
  };
})();

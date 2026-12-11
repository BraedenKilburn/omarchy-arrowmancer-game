'use strict';
// Everything over the world: the score and combo panels, hearts, Nova bar, callouts and screen flashes.

const Hud = (() => {
  const BAR = { width: 4.8, height: 0.4, border: 0.1 };
  const hearts = [];
  let barBack, barFill;
  let shownCombo = null;                                  // null: redraw without a pop
  let calloutLeft = 0, calloutLength = 1, flashLeft = 0;

  function replayAnimation(element, name) {
    element.classList.remove('pop', 'lost');
    void element.offsetWidth;                             // restarts it if it was already running
    if (name) element.classList.add(name);
  }

  function drawCombo() {
    const { combo } = run;
    if (combo === shownCombo) return;
    const el = $('combo-now');
    el.textContent = `x${combo}`;
    el.style.color = combo >= 30 ? PALETTE.magenta : combo >= 20 ? PALETTE.orange : combo >= 10 ? PALETTE.yellow : '';
    replayAnimation(el, shownCombo === null ? null : combo > shownCombo ? 'pop' : combo === 0 && shownCombo >= 3 ? 'lost' : null);
    $('combo-mult').textContent = `${comboMultiplier(combo).toFixed(1)}×`;
    $('combo-best').textContent = run.bestCombo;
    // Fills toward the next EMPOWERED cast; flashes when the very next cast is empowered.
    const step = combo % EMPOWER_EVERY;
    $('empower-fill').style.width = `${(step / (EMPOWER_EVERY - 1)) * 100}%`;
    $('empower').classList.toggle('ready', step === EMPOWER_EVERY - 1);
    shownCombo = combo;
  }

  function drawNova(time) {
    const ready = run.mana >= MANA.full, { m, y, W } = Colors.rgb;
    barFill.scale.x = Math.max(0.001, run.mana / MANA.full);
    barFill.material.color.copy(ready ? (Math.floor(time * 6) % 2 ? y : W) : m);
    $('nova-hint').style.visibility = ready && Round.playing && Math.floor(time * 3) % 3 !== 0 ? 'visible' : 'hidden';
  }

  function drawOverlays(dt) {
    calloutLeft -= dt;
    $('callout').style.opacity = THREE.MathUtils.clamp(calloutLeft * 3, 0, 1);
    $('callout').style.transform = `scale(${1 + Math.max(0, calloutLeft - calloutLength + 0.12) * 3})`;
    flashLeft -= dt;
    $('flash').style.opacity = Math.max(0, flashLeft) * 1.2;
  }

  return {
    callout(text, color = PALETTE.accent, seconds = 1) {
      $('callout').textContent = text;
      $('callout').style.color = color;
      calloutLeft = calloutLength = seconds;
    },
    flash(color, seconds = 0.3) { $('flash').style.background = color; flashLeft = seconds; },
    popScore() { replayAnimation($('score'), 'pop'); },
    showWave(n) { $('wave').textContent = `WAVE ${n}`; },

    build() {
      for (let i = 0; i < MAX_HEARTS; i++) hearts.push(addMesh(Sprites.kinds.heart.geo, Sprites.kinds.heart.mats[0], LAYER.hud));
      const plain = color => new THREE.MeshBasicMaterial({ color, depthTest: false });
      barBack = addMesh(new THREE.PlaneGeometry(BAR.width + BAR.border * 2, BAR.height + BAR.border * 2), plain(Colors.rgb.k), LAYER.hud);
      const fill = new THREE.PlaneGeometry(BAR.width, BAR.height);
      fill.translate(BAR.width / 2, 0, 0);                // grows from its left end
      barFill = addMesh(fill, plain(Colors.rgb.m), LAYER.hudFill);
    },

    resized() {
      const barY = View.top - 2.5;
      hearts.forEach((heart, i) => heart.position.set(snap(i - (MAX_HEARTS - 1) / 2), snap(View.top - 2.0), 0));
      barBack.position.set(0, snap(barY), 0);
      barFill.position.set(-BAR.width / 2, snap(barY), 0);
      // The Nova bar's HTML label and hint sit on and under it, sized to the world's pixels.
      const unit = innerHeight / View.height, y = (View.top - barY) * unit;
      Object.assign($('nova-label').style, { top: `${y}px`, fontSize: `${Math.max(11, unit * 0.32)}px` });
      Object.assign($('nova-hint').style, { top: `${y + unit * 0.75}px`, fontSize: `${Math.max(12, unit * 0.45)}px` });
    },

    reset() { shownCombo = null; this.showWave(run.wave); },

    themeChanged() {
      shownCombo = null;
      barBack.material.color.copy(Colors.rgb.k);
    },

    draw(dt, time) {
      drawCombo();
      drawNova(time);
      hearts.forEach((heart, i) => { heart.material = Sprites.kinds.heart.mats[i < run.hearts ? 0 : 1]; });
      drawOverlays(dt);
    },
  };
})();

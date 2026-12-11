'use strict';
// Everything over the world: the score and combo panels, hearts, Nova bar, callouts and screen flashes.

const Hud = (() => {
  const BAR = { width: 4.8, height: 0.4, border: 0.1 };
  const hearts = [];
  let barBack, barFill;
  let shownCombo = null, shownEvery = 0;                  // null: redraw without a pop
  let calloutLeft = 0, calloutLength = 1, flashLeft = 0;

  function replayAnimation(element, name) {
    element.classList.remove('pop', 'lost');
    void element.offsetWidth;                             // restarts it if it was already running
    if (name) element.classList.add(name);
  }

  function drawCombo() {
    const { combo, perks: { empowerEvery } } = run;
    if (combo === shownCombo && empowerEvery === shownEvery) return;
    const el = $('combo-now');
    el.textContent = `x${combo}`;
    el.style.color = combo >= 30 ? PALETTE.magenta : combo >= 20 ? PALETTE.orange : combo >= 10 ? PALETTE.yellow : '';
    replayAnimation(el, shownCombo === null ? null : combo > shownCombo ? 'pop' : combo === 0 && shownCombo >= 3 ? 'lost' : null);
    $('combo-mult').textContent = `${comboMultiplier(combo).toFixed(1)}×`;
    $('combo-best').textContent = run.bestCombo;
    // Fills toward the next EMPOWERED cast; flashes when the very next cast is empowered.
    const step = combo % empowerEvery;
    $('empower-fill').style.width = `${(step / (empowerEvery - 1)) * 100}%`;
    $('empower').classList.toggle('ready', castsToEmpowered() === 1);
    shownCombo = combo; shownEvery = empowerEvery;
  }

  function drawNova(time) {
    const ready = run.mana >= MANA.full, { m, y, W } = Colors.rgb;
    barFill.scale.x = Math.max(0.001, run.mana / MANA.full);
    barFill.material.color.copy(ready ? (Math.floor(time * 6) % 2 ? y : W) : m);
    // Once it's ready the bar itself says which key to press, in dark letters on the bright fill.
    $('nova-label').textContent = !run.perks.nova ? 'NO NOVA' : ready && !Relics.offering ? 'PRESS SPACE' : 'NOVA';
    $('nova-label').classList.toggle('ready', ready);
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
    showWave(n) { $('wave').textContent = `${run.twist ? `${run.twist.name} · ` : ''}WAVE ${n}`; },

    build() {
      for (let i = 0; i < MAX_HEARTS; i++) hearts.push(addMesh(Sprites.kinds.heart.geo, Sprites.kinds.heart.mats[0], LAYER.hud));
      // Transparent like the sprites: three.js draws opaque meshes first, whatever their layer, so clouds would cover them.
      const plain = color => new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true });
      barBack = addMesh(new THREE.PlaneGeometry(BAR.width + BAR.border * 2, BAR.height + BAR.border * 2), plain(Colors.rgb.k), LAYER.hud);
      const fill = new THREE.PlaneGeometry(BAR.width, BAR.height);
      fill.translate(BAR.width / 2, 0, 0);                // grows from its left end
      barFill = addMesh(fill, plain(Colors.rgb.m), LAYER.hudFill);
    },

    resized() {
      const barY = snap(View.top - 2.5);
      barBack.position.set(0, barY, 0);
      barFill.position.set(-BAR.width / 2, barY, 0);
      // The Nova bar's HTML label sits on it, sized to the world's pixels.
      const unit = innerHeight / View.height, y = (View.top - barY) * unit;
      Object.assign($('nova-label').style, { top: `${y}px`, fontSize: `${Math.max(11, unit * 0.32)}px` });
    },

    reset() { shownCombo = null; this.showWave(run.wave); },

    themeChanged() {
      shownCombo = null;
      barBack.material.color.copy(Colors.rgb.k);
    },

    draw(dt, time) {
      drawCombo();
      drawNova(time);
      const { maxHearts } = run.perks;
      hearts.forEach((heart, i) => {
        heart.visible = i < maxHearts;
        heart.position.set(snap(i - (maxHearts - 1) / 2), snap(View.top - 2.0), 0);
        heart.material = Sprites.kinds.heart.mats[i < run.hearts ? 0 : 1];
      });
      drawOverlays(dt);
    },
  };
})();

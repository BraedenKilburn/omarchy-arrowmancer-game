'use strict';
// The horde: who is on the field, how they move and how they look. What hurts them is in combat.js.

const Enemies = (() => {
  let list = [];

  function spawn(type, x = View.halfW + 1.5) {
    const n = run.wave, config = ENEMIES[type], kind = Sprites.kinds[type];
    const e = {
      type, x, shownX: x,                                 // shownX eases after x, so shoves look smooth
      phase: random() * 6,                                // so foes don't move in step
      doomed: false,                                      // a spell is on its way to it
      scorchedAt: -Infinity,                              // run.time when its runes were last burnt
      flash: 0, slow: 0, spit: 2.5,                       // seconds left
      hp: 1, baseY: 0, cursedChance: 0,
      ...config.stats(n),
    };
    if (!config.neverCursed) e.cursedChance = Math.max(e.cursedChance, lateCurseChance(n), run.perks.curseChance);
    e.speed *= PACE.haste(n);
    e.maxHp = e.hp;
    e.y = e.baseY;
    e.mesh = addMesh(kind.geo, kind.mats[0], type === 'dragon' ? LAYER.dragon : LAYER.enemies);
    e.mesh.position.set(snap(x), snap(e.y), 0);
    Runes.assign(e);
    list.push(e);
    if (type === 'dragon') { Sound.noise(0.9, 0.2, 350); Sound.tone(200, 0.8, 'sawtooth', 70, 0.09); }
    return e;
  }

  function spitFireball(dragon) {
    const f = spawn('fireball', dragon.x - 2.0);
    f.startX = f.x; f.startY = f.y = dragon.y + 1.2;
    Sound.noise(0.4, 0.18, 1500); Sound.tone(500, 0.3, 'sawtooth', 150, 0.07);
    Particles.emit(f.x, f.y + 0.4, ['o', 'y', 'r'], 14, 3, 0.4, 2);
  }

  // A dragon flies in, then hovers out of reach and spits fireballs.
  function moveDragon(e, dt) {
    const hoverX = Math.min(7, View.halfW - 2.6);
    if (e.x > hoverX) e.x = Math.max(hoverX, e.x - e.speed * dt);
    e.y = e.baseY + Math.sin(run.time * 1.6 + e.phase) * 0.5;
    if (e.x <= hoverX + 0.6 && (e.spit -= dt) <= 0) { e.spit = Math.max(2.6, 4.8 - run.wave * 0.1); spitFireball(e); }
  }

  function march(e, dt) {
    const { clamp, lerp } = THREE.MathUtils;
    if (e.slow > 0) e.slow -= dt;
    e.x -= e.speed * (e.slow > 0 ? 0.35 : 1) * dt;
    if (e.type === 'bat') e.y = e.baseY + Math.sin(run.time * 3 + e.phase) * 0.6;
    else if (e.type === 'fireball') e.y = lerp(0.9, e.startY, clamp((e.x - WIZARD_X) / (e.startX - WIZARD_X), 0, 1));
  }

  // An orc's sprite shows the armour it has left.
  const lookOf = e => Sprites.kinds[e.type === 'orc' ? ['orc', 'orcShield', 'orcArmored'][Math.min(e.hp - 1, 2)] : e.type];

  function drawOne(e, dt, time) {
    const { w, h } = Sprites.kinds[e.type], look = lookOf(e);
    e.shownX = THREE.MathUtils.damp(e.shownX, e.x, 18, dt);
    e.mesh.position.set(snap(e.shownX), snap(e.y), 0);
    e.flash -= dt;
    if (e.slow > 0 && Round.playing && Math.random() < 0.35) Particles.emit(e.shownX + (Math.random() - 0.5) * w, e.y + Math.random() * h, ['c', 'W'], 1, 0.3, 0.5, -1.5);
    const white = e.flash > 0 || (e.doomed && Math.floor(time * 20) % 2);
    e.mesh.material = white ? look.flash : look.mats[Math.floor(time * ENEMIES[e.type].frameRate + e.phase) % look.mats.length];
    Runes.draw(e, e === Enemies.target, dt, time);
    if (e.type === 'fireball' && Math.random() < 0.6) Particles.emit(e.x + 0.4, e.y + 0.45, ['o', 'y', 'r'], 1, 0.6, 0.35, 1);
  }

  return {
    target: null,      // the foe shown on the rune bar, as of the last step

    get all() { return [...list]; },                      // a copy, safe to loop over while foes die
    get none() { return list.length === 0; },
    has: e => list.includes(e),
    middleY: e => e.y + Sprites.kinds[e.type].h / 2,
    spawn,

    // The foe the next rune goes to: the nearest one on screen that isn't already about to be hit,
    // nor `except`.
    nearest(except = null) {
      let nearest = null;
      for (const e of list) if (e !== except && !e.doomed && e.x < View.halfW - 0.6 && (!nearest || e.x < nearest.x)) nearest = e;
      return nearest;
    },

    remove(e) {
      scene.remove(e.mesh);
      Runes.remove(e);
      list = list.filter(other => other !== e);
      if (this.target === e) this.target = null;
    },

    reset() { for (const e of list) this.remove(e); },

    // Moves everyone; calls reachedTower(e) for each foe that gets to the wizard.
    update(dt, reachedTower) {
      run.grace = Math.max(0, run.grace - dt);
      for (const e of this.all) {
        if (e.doomed || run.grace > 0) continue;
        if (e.type === 'dragon') { moveDragon(e, dt); continue; }
        march(e, dt);
        if (e.x <= WIZARD_X + 1.3) { reachedTower(e); if (!Round.playing) return; }
      }
    },

    draw(dt, time) { for (const e of list) drawOne(e, dt, time); },
  };
})();

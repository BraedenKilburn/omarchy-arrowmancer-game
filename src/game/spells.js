'use strict';
// Spells: longer rune sequences cast bigger ones. Each entry of BOOK is a spell:
//   name, big   what it's called, and when EMPOWERED       color   a key of Colors
//   instant     strikes at once, rather than flying there
//   land(hit)   what it does where it lands, on top of the one hit to its target. `hit` has the
//               target, where it was (x, y), the other foes on screen, and whether it's empowered.

const Spells = (() => {
  const BOLT_SPEED = 26;
  const { emit, ring, impact, zap } = Particles;
  const byDistance = (foes, x) => [...foes].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  const within = (foes, x, radius) => foes.filter(e => Math.abs(e.x - x) <= radius);

  const BOOK = [
    {   // One hit · empowered: arcs to the nearest other foe
      name: 'SPARK', big: 'SPARK BURST', color: 'y',
      land({ x, y, others, empowered }) {
        const [e] = byDistance(others, x);
        if (!empowered || !e) return;
        zap(x, y, e.x, Enemies.middleY(e));
        impact(e.x, Enemies.middleY(e));
        Combat.splash(e);
      },
    },
    {   // Scorches runes off foes close beside the target · empowered: hits them, wider
      name: 'FIREBOLT', big: 'INFERNO', color: 'o',
      land({ x, y, others, empowered }) {
        const radius = empowered ? 6 : run.perks.fireRadius;
        ring(x, y, radius, 'o', empowered ? 60 : 30);
        emit(x, y, ['o', 'r', 'y'], empowered ? 60 : 24, empowered ? 8 : 4, 0.6, -3);
        Sound.noise(0.35, 0.18, 800);
        const near = within(others, x, radius);
        if (near.length && !empowered) Relics.used('ember');
        for (const e of near) {
          emit(e.x, Enemies.middleY(e), ['o', 'r'], 12, 3, 0.5, -4);
          if (empowered) Combat.splash(e); else Combat.scorch(e, run.perks.fireScorch, ['o', 'r', 'y']);
        }
      },
    },
    {   // Slows the target and foes behind it · empowered: the whole field
      name: 'FROST LANCE', big: 'BLIZZARD', color: 'c',
      land({ target, x, y, others, empowered }) {
        const { frostSeconds, frostReach } = run.perks, seconds = frostSeconds + (empowered ? 1.5 : 0);
        ring(x, y, empowered ? 6 : 3, 'c', empowered ? 60 : 30);
        Sound.tone(1800, 0.3, 'triangle', 900, 0.06);
        Relics.used('frost');
        target.slow = Math.max(target.slow, seconds);
        for (const e of others) if (empowered || (e.x >= x - 0.5 && e.x - x <= frostReach)) {
          e.slow = Math.max(e.slow, seconds);
          emit(e.x, Enemies.middleY(e), ['c', 'W'], 10, 2, 0.6, 0);
        }
        if (empowered) Hud.flash(PALETTE.cyan, 0.4);
      },
    },
    {   // Chains to the nearest foes, scorching 1 rune · empowered: hits every foe on screen
      name: 'LIGHTNING', big: 'STORM', color: 'y', instant: true,
      land({ x, y, others, empowered }) {
        const chain = byDistance(others, x).slice(0, empowered ? Infinity : run.perks.chains);
        if (chain.length > BASE_PERKS.chains && !empowered) Relics.used('rod');
        let fromX = x, fromY = y;
        for (const e of chain) {
          const toX = e.x, toY = Enemies.middleY(e);
          zap(fromX, fromY, toX, toY, empowered ? 16 : 24);
          impact(toX, toY);
          fromX = toX; fromY = toY;
          if (empowered) Combat.splash(e); else Combat.scorch(e, 1, ['y', 'W', 'c']);
        }
        if (chain.length) { Sound.noise(0.3, 0.2, 6000); Sound.tone(900, 0.2, 'sawtooth', 200, 0.06); }
      },
    },
    {   // Scorches 2 runes off everything around it · empowered: meteors on every foe
      name: 'ARCANE COMET', big: 'METEOR SHOWER', color: 'm',
      land({ x, y, others, empowered }) {
        const radius = empowered ? Infinity : 4.5;
        ring(x, y, Math.min(radius, 5), 'm', 48);
        emit(x, y, ['m', 'W', 'c'], 40, 9, 0.7, 0);
        Shake.atLeast(empowered ? 0.8 : 0.45);
        Sound.noise(0.6, 0.3, 600);
        for (const e of within(others, x, radius)) {
          const ey = Enemies.middleY(e);
          if (empowered) for (let i = 0; i < 12; i++) emit(e.x + 1.5 - i * 0.12, ey + 4 - i * 0.33, ['m', 'W', 'o'], 2, 0.4, 0.4, 0);
          impact(e.x, ey);
          if (empowered) Combat.splash(e); else Combat.scorch(e, 2, ['m', 'W']);
        }
      },
    },
  ];
  // Two runes cast the first spell, three the second, and so on.
  const spellFor = runes => BOOK[THREE.MathUtils.clamp(runes - 2, 0, BOOK.length - 1)];

  const BOLT = new THREE.PlaneGeometry(1.0, 1.0);
  let bolts = [];        // spells in flight

  function land(target, spell, empowered) {
    const others = Enemies.all.filter(e => e !== target && !e.doomed && e.x < View.halfW + 0.5);
    const hit = { target, x: target.x, y: Enemies.middleY(target), others, empowered };
    impact(hit.x, hit.y);
    Combat.hit(target);
    spell.land(hit);
  }

  // Bolts shimmer through the rainbow, twinkle between two star shapes, pulse, and leave a
  // colour-cycling trail wrapped in a double helix of sparks.
  function drawBolt(b, dt) {
    b.age += dt;
    const colorAt = offset => RAINBOW[(RAINBOW.indexOf(b.spell.color) + Math.floor(b.age * 14) + offset) % RAINBOW.length];
    b.mesh.material = Sprites.stars[colorAt(0)][Math.floor(b.age * 18) % 2];
    b.mesh.scale.setScalar((b.empowered ? 2 : 1) * (1 + Math.round(Math.sin(b.age * 30)) * 0.2));
    b.mesh.position.set(snap(b.x), snap(b.y), 0);
    const twist = b.age * 22;
    emit(b.x, b.y + Math.sin(twist) * 0.45, [colorAt(0)], 1, 0.2, 0.45, 0);
    emit(b.x, b.y + Math.sin(twist + Math.PI) * 0.45, [colorAt(3)], 1, 0.2, 0.45, 0);
    emit(b.x, b.y, [colorAt(0), 'W'], 2, 0.8, 0.3, 0);
  }

  return {
    get none() { return bolts.length === 0; },

    reset() {
      for (const b of bolts) scene.remove(b.mesh);
      bolts = [];
    },

    // Casts the spell for the runes just finished at that foe.
    cast(target) {
      target.doomed = true;
      addCombo();
      Wizard.cast();
      const spell = spellFor(target.live), { x, y } = Wizard.orb, empowered = run.combo % run.perks.empowerEvery === 0;
      Sound.tone(330 + Math.min(run.combo, 20) * 15, 0.22, 'sawtooth', 990, 0.07); Sound.noise(0.12, 0.08, 4000);
      emit(x, y, [spell.color, 'W'], empowered ? 40 : 14, empowered ? 8 : 4, 0.35, 0);
      if (empowered) {
        Relics.used('sigil');
        Hud.callout(`EMPOWERED ${spell.big}!  x${run.combo}`, PALETTE.magenta, 1.6);
        Hud.flash(Colors.hex[spell.color], 0.3);
        Shake.atLeast(0.3);
        Sound.fanfare([523, 784, 1047, 1568], 60, 'triangle');
      } else Hud.callout(`${spell.name}!`, Colors.hex[spell.color], 0.8);
      if (spell.instant) {
        zap(x, y, target.x, Enemies.middleY(target), 40);
        land(target, spell, empowered);
      } else {
        const mesh = addMesh(BOLT, Sprites.stars[spell.color][0], LAYER.bolts);
        mesh.position.set(x, y, 0);
        bolts.push({ x, y, target, spell, empowered, mesh, age: 0 });
      }
    },

    // The Nova blasts everyone on screen for a share of their points; a dragon only takes a hit. It
    // changes what is being typed, so a stray key is forgiven.
    nova() {
      const { novaPoints, novaHits } = run.perks;
      run.mana = 0; run.forgive = 0.5;
      Relics.used('nova');
      Shake.amount = 0.5; Hud.flash(PALETTE.magenta, 0.5);
      Hud.callout('ARCANE NOVA!', PALETTE.magenta, 1.3);
      Sound.noise(0.8, 0.3, 2500); Sound.fanfare([262, 330, 392, 523, 659], 50, 'sawtooth');
      emit(Wizard.orb.x, Wizard.orb.y, ['m'], 90, 14, 0.9, 0);
      for (const e of Enemies.all) {
        if (e.doomed || e.x > View.halfW) continue;
        if (e.type !== 'dragon') Combat.kill(e, novaPoints);
        else for (let i = 0; i < novaHits; i++) Combat.splash(e);
      }
    },

    update(dt) {
      const step = BOLT_SPEED * dt;
      for (const b of [...bolts]) {
        const alive = Enemies.has(b.target);
        const dx = b.target.x - b.x, dy = Enemies.middleY(b.target) - b.y, distance = Math.hypot(dx, dy);
        if (alive && distance > step) { b.x += dx / distance * step; b.y += dy / distance * step; continue; }
        scene.remove(b.mesh);
        bolts = bolts.filter(other => other !== b);
        if (alive) land(b.target, b.spell, b.empowered);
      }
    },

    draw(dt) { if (Round.playing) for (const b of bolts) drawBolt(b, dt); },
  };
})();

'use strict';
// Relics: between some waves the player picks one of three, by typing the runes on its card. What each
// one does is in RELICS (config.js), which changes run.perks; the systems read their numbers from there.
// Nothing here can fizzle: a wrong rune only starts the choice over.
//
// The ones held sit on a shelf under the score. A relic jumps when it does something (`used`), glows when
// it's about to matter and dims when it's used up.

const Relics = (() => {
  const CHOICES = 3, RUNES = 3, SETTLE = 0.7;             // seconds of ignoring keys left over from the fight
  let cards = [];                                         // on offer: { relic, seq, element, tiles }
  let chosen = null, progress = 0, settle = 0, done = null;
  let held = new Map();                                   // relic → how many the player has
  let shelf = [];                                         // { relic, element } of each one kept

  const count = relic => held.get(relic) ?? 0;
  const available = relic => count(relic) < (relic.max ?? Infinity) && (relic.when?.() ?? true);

  function shuffled(items) {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function makeElement(tag, className, text = '') {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }

  function makeIcon({ id }) {
    const canvas = spriteCanvas(RELIC_ART[id]);
    canvas.className = 'icon';
    return canvas;
  }

  function makeCard(relic, first) {
    const element = makeElement('div', 'relic'), line = makeElement('div', 'runes');
    const seq = [first, ...Array.from({ length: RUNES - 1 }, () => DIRS[Math.floor(random() * 4)])];
    const tiles = seq.map(() => canvas2d(11, 11));
    line.append(...tiles.map(g => g.canvas));
    element.append(makeIcon(relic), makeElement('div', 'name', relic.name + (count(relic) && relic.max ? ' II' : '')), makeElement('div', 'text', relic.text), line);
    return { relic, seq, element, tiles };
  }

  // Copies the rune tiles' pixels from the sprites, so cards match the field and the theme.
  function paint() {
    for (const card of cards) {
      const active = card === chosen;
      card.element.classList.toggle('active', active);
      card.tiles.forEach((g, i) => {
        const at = active ? progress : 0, style = i < at ? 'done' : i === at ? 'next' : 'normal';
        g.clearRect(0, 0, 11, 11);
        g.drawImage(Sprites.runes[style][card.seq[i]].map.image, 0, 0);
      });
    }
  }

  function close() {
    cards = []; chosen = null; progress = 0; done = null;
    $('relics').classList.remove('show');
    $('relic-cards').replaceChildren();
  }

  // Fills the shelf, and the fuller list on the pause screen.
  function showHeld() {
    const kept = [...held].filter(([relic]) => !relic.instant);
    shelf = kept.map(([relic, n]) => {
      const element = makeElement('div', 'chip');
      element.append(makeIcon(relic));
      if (n > 1) element.append(makeElement('span', 'count', `×${n}`));
      return { relic, element };
    });
    $('relic-shelf').replaceChildren(...shelf.map(({ element }) => element));
    $('relics-held').replaceChildren(...kept.map(([relic, n]) => {
      const row = makeElement('div', 'held');
      row.append(makeIcon(relic), makeElement('b', 'key', relic.name + (n > 1 ? ` ×${n}` : '')), makeElement('span', '', relic.text));
      return row;
    }));
  }

  function take(relic) {
    held.set(relic, count(relic) + 1);
    relic.take(run.perks);
    showHeld();
    Hud.callout(`${relic.name}!`, PALETTE.yellow, 1.4);
    Hud.flash(PALETTE.yellow, 0.25);
    Particles.emit(Wizard.orb.x, Wizard.orb.y, ['y', 'W', 'c'], 50, 6, 0.8, 0);
    Sound.fanfare([659, 880, 1319], 80, 'triangle');
    Relics.used(relic.id);
    const next = done;
    close();
    next();
  }

  return {
    get offering() { return cards.length > 0; },

    // Makes a relic jump on the shelf, if the player has it: call it where the relic makes a difference.
    used(id) {
      shelf.find(({ relic }) => relic.id === id)?.element.animate([
        { transform: 'scale(1.7)', borderColor: 'var(--yellow)', background: 'var(--yellow)' },
        { transform: 'scale(1.25)', borderColor: 'var(--yellow)', offset: 0.5 },
        { transform: 'none' },
      ], { duration: 700, easing: 'ease-out' });
    },

    // Puts relics on offer, and calls onTaken() once one is picked. False if there's no choice left to give.
    offer(onTaken) {
      const relics = shuffled(RELICS.filter(available)).slice(0, CHOICES);
      if (relics.length < 2) return false;
      const firsts = shuffled(DIRS);                      // all different, so the first rune picks the card
      cards = relics.map((relic, i) => makeCard(relic, firsts[i]));
      chosen = null; progress = 0; settle = SETTLE; done = onTaken;
      $('relic-cards').replaceChildren(...cards.map(({ element }) => element));
      $('relics').classList.add('show');
      paint();
      Hud.callout('', undefined, 0);                      // the last spell's name would cover the heading
      Sound.fanfare([523, 659, 880], 90, 'triangle');
      return true;
    },

    press(direction) {
      if (settle > 0) return;
      if (chosen?.seq[progress] === direction) progress++;
      else {
        chosen = cards.find(({ seq }) => seq[0] === direction) ?? null;
        progress = chosen ? 1 : 0;
      }
      const note = chosen ? NOTES[progress - 1] : 140;
      Sound.tone(note, 0.09, 'square', note, 0.07);
      if (progress === RUNES) take(chosen.relic); else paint();
    },

    reset() { close(); held = new Map(); settle = 0; showHeld(); },
    update(dt) { settle = Math.max(0, settle - dt); },

    draw() {
      for (const { relic, element } of shelf) {
        element.classList.toggle('ready', !!relic.ready?.());
        element.classList.toggle('spent', !!relic.spent?.());
      }
    },

    themeChanged() {
      paint();
      showHeld();
      for (const { relic, element } of cards) element.querySelector('.icon').replaceWith(makeIcon(relic));
    },
  };
})();

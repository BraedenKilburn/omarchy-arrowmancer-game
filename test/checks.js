'use strict';
// Checks run by test/run.sh, inside the real game. Each stands for a bug that was found once: add one with
// every fix. They place foes by hand, press real keys and step the rules themselves, so they don't depend
// on the clock. F1 to F11 are the findings in audit/STATE_MACHINE_AUDIT.md.
const out = []; const log = (n, o) => out.push('      ' + n + ': ' + JSON.stringify(o));
let failed = 0;
const check = (n, ok, o) => { if (!ok) failed++; out.push((ok ? 'PASS  ' : 'FAIL  ') + n + ': ' + JSON.stringify(o)); };
const noFizzle = n => check(n, run.misses === 0 && run.combo > 0, snapS());
const CODE = { U:'ArrowUp', D:'ArrowDown', L:'ArrowLeft', R:'ArrowRight' };
const key = code => dispatchEvent(new KeyboardEvent('keydown', { code, bubbles:true, cancelable:true }));
const type = d => key(CODE[d]);
const STEP = 1/120;
const tick = (seconds = STEP) => { for (let i = Math.round(seconds/STEP); i > 0 && Round.playing; i--) Input.duringStep(() => Arrowmancer.update(STEP)); };
// A started round with the wave script parked, so only the foes placed here are on the field.
function begin(wave = 8) {
  Round.prepare(false); Arrowmancer.reset(); Input.dropStep(); Round.show('playing');
  Waves.update = () => {}; run.wave = wave;
}
const foe = (kind, x, seq, extra = {}) => {
  const e = Enemies.spawn(kind, x); e.len = seq.length; e.cursedChance = 0; Runes.assign(e);
  e.seq = [...seq]; e.cursed = e.seq.map(() => false); e.progress = 0; e.live = e.len; Object.assign(e, extra); return e;
};
const name = e => e ? e.tag : null;
const snapS = () => ({ target: name(Enemies.nearest()), combo: run.combo, misses: run.misses, mana: run.mana, stun: +run.stun.toFixed(2), forgive: +run.forgive.toFixed(2) });
const realWaves = Waves.update;

function sync() {
  // an orc survives its bolt and takes the focus back mid-sequence
  begin(); run.combo = 5; run.mana = 50;
  foe('orc', -2, 'UR', { hp: 2, maxHp: 2, tag: 'A-orc' }); foe('goblin', 1.5, 'LDLD', { tag: 'B-goblin' }); tick();
  type('U'); type('R'); tick();
  type('L'); tick(0.05); type('D'); tick(0.05); 
  let w = 0; while (name(Enemies.nearest()) === 'B-goblin' && w < 2) { tick(); w += STEP; }
  const A = Enemies.nearest(); A.seq = [...'UU'].slice(0); A.cursed = [false,false];
  type('L'); tick(); noFizzle('F1 knocked-back orc returns');

  // dragon spits a fireball in front of itself mid-sequence
  begin(10); run.combo = 5;
  const d = foe('dragon', 7, 'UUUUU', { tag: 'dragon', spit: 0.1 }); tick(); type('U'); type('U'); tick(); 
  tick(0.2); const f = Enemies.nearest(); f.tag = f.type; f.seq = ['L','L']; f.cursed = [false,false];
  type('U'); tick(); noFizzle('F1 fireball cuts in');

  // a bat overtakes
  begin(); run.combo = 5;
  foe('goblin', 0, 'UUUU', { tag: 'goblin' }); foe('bat', 0.1, 'LL', { tag: 'bat' }); tick(); type('U'); tick(0.3);
  type('U'); tick(); noFizzle('F1 bat overtakes');

  // hurt mid-sequence; the next key of the same burst, 50 ms later
  begin(); run.mana = 50;
  foe('goblin', WIZARD_X + 1.5, 'UUUU', { tag: 'A' }); foe('goblin', -5, 'LLLL', { tag: 'B' }); tick(); type('U'); 
  let cleared = 0; const h = run.hearts; while (run.hearts === h) tick();
  const h1 = snapS(); tick(0.05); type('U'); tick(); check('F2 key typed just after a hurt', run.misses === 0 && run.mana === h1.mana, snapS());

  // splash scorches the tail of the foe being typed; the player finishes the runes they had read
  begin(); run.combo = 4; run.mana = 50;
  foe('goblin', -2, 'UUU', { tag: 'A' }); foe('goblin', 0, 'LRLR', { tag: 'B' }); foe('goblin', 3.5, 'DDDD', { tag: 'C' }); tick();
  type('U'); type('U'); type('U'); tick(); type('L'); tick(0.05); type('R'); tick(0.05);
  while (!Spells.none) tick(); const s3 = { ...snapS(), live: Enemies.nearest().live, progress: Enemies.nearest().progress };
  type('L'); tick(0.08); const s3b = snapS(); type('R'); tick(); noFizzle('F4 burnt rune already on its way');

  // empowered Storm is instant: it replaces the next foe's runes without forgiving
  begin(); run.combo = 9; run.toEmpowered = 1; run.mana = 50;
  foe('goblin', -2, 'UUUUU', { tag: 'A' }); foe('orc', 1, 'LLL', { hp: 2, maxHp: 2, tag: 'B' }); tick();
  for (let i = 0; i < 5; i++) type('U'); tick(); const s4 = { ...snapS(), Bseq: 'LLL -> ' + Enemies.nearest().seq.join('') };
  const need = Runes.needed(Enemies.nearest()); type(need === 'L' ? 'R' : 'L'); tick(); noFizzle('F5 Empowered Storm rewrites the next foe');

  // the player's own mistakes still fizzle: alone, after a normal cast, and once forgiveness runs out
  begin(); foe('goblin', 0, 'UUUU', { tag: 'A' }); tick(); type('U'); type('L'); tick(); check('own mistake fizzles', run.misses === 1 && run.stun > 0, snapS());
  begin(); foe('goblin', -2, 'UU', { tag: 'A' }); foe('goblin', 3, 'LLL', { tag: 'B' }); tick(); type('U'); type('U'); type('R'); tick(); check('own mistake after a cast fizzles', run.misses === 1, snapS());
  begin(); foe('goblin', 0, 'UUUU', { tag: 'A' }); tick(); foe('bat', -1, 'LL', { tag: 'bat' }); tick(0.6); type('R'); tick(); check('own mistake 0.6 s after a switch fizzles', run.misses === 1, snapS());

  // Quick Sigil never puts the next Empowered cast off, and the counting matches what is cast
  const sigil = RELICS.find(r => r.id === 'sigil'), bad = [];
  for (const start of [10, 5]) for (let c = 0; c < 80; c++) { begin(); run.perks.empowerEvery = run.toEmpowered = start; for (let i = 0; i < c; i++) addCombo(); const was = run.toEmpowered; sigil.take(run.perks); if (run.toEmpowered !== Math.max(1, was - 2)) bad.push([start, c, was, run.toEmpowered]); }
  check('F3 Quick Sigil brings it closer', bad.length === 0, bad);
  begin(); const at = []; for (let i = 1; i <= 30; i++) if (addCombo()) at.push(i); loseCombo(); for (let i = 1; i <= 10; i++) if (addCombo()) at.push(i); check('every 10th cast is Empowered, from 0 after a fizzle', '' + at === '10,20,30,10', at);

  // Nova re-announce after a fizzle
  begin(); let said = []; const co = Hud.callout; Hud.callout = function (t, ...r) { said.push(t); return co.call(this, t, ...r); };
  run.mana = 100; tick(); foe('goblin', 5, 'UUUUUUUU', { tag: 'A' }); tick(); type('L'); tick(0.4); const m = run.mana; for (let i = 0; i < 5; i++) { type('U'); tick(); }
  check('F9 NOVA READY! said again', said.filter(t => t === 'NOVA READY!').length === 2, said);
  Hud.callout = co;

  // both of No Nova's gifts are named
  const day = [20260101, 20260102, 20260103, 20260104].find(d => twistOn(d).gifts), offer = Relics.offer; let given = 0, told = [];
  Round.prepare(day); Arrowmancer.reset(); Round.show('playing'); Waves.update = realWaves;
  Relics.offer = cb => { cb(RELICS[given++]); return true; }; Hud.callout = function (t, ...r) { told.push(t); return co.call(this, t, ...r); };
  tick(0.1); check('F11 both gifts named', told.some(t => t.includes('EMBER RING') && t.includes('DEEP FROST')), told); Relics.offer = offer; Hud.callout = co;
}
// A player who never presses a wrong rune for what they see, `react` seconds late, one key each `gap` seconds.
function bot(react, gap, waves) {
  Waves.update = realWaves; Relics.offer = () => false;
  Round.prepare(false); Arrowmancer.reset(); Input.dropStep(); Round.show('playing');
  let gen = 0; const assign = Runes.assign; Runes.assign = e => { assign.call(Runes, e); e.gen = ++gen; if (e.hp < e.maxHp) e.justBack = run.time; };
  const past = [], causes = {}; let foeNow = null, idx = 0, plan = null, doneGen = { at: new Map(), has(g) { return run.time - (this.at.get(g) ?? -9) < react + 0.05; }, add(g) { this.at.set(g, run.time); } }, thefts = {}, was = null, next = 0, lastHurt = -9, hurts = 0, pressed = 0, casts = 0, empowered = 0;
  const look = () => Enemies.all.filter(e => !e.doomed && e.x < View.halfW - 0.6).sort((a, b) => a.x - b.x).map(e => ({ e, gen: e.gen, live: e.live, progress: e.progress, keys: e.seq.map((d, i) => e.cursed[i] ? OPPOSITE[d] : d) }));
  while (Round.playing && run.wave <= waves && run.time < 900) {
    past.push(look()); if (past.length > Math.round(react / STEP)) past.shift();
    run.hearts = 5;
    if (run.time >= next) {
      const seen = past[0], same = plan && seen.find(s => s.gen === plan.gen), front = seen.find(s => !doneGen.has(s.gen));
      // Keep going on the foe in hand while it still looks like the one to type; otherwise take what's in front.
      if (!plan || doneGen.has(plan.gen) || run.time - plan.since > react && (!same || front !== same)) { plan = front ? { ...front, i: front.progress, since: run.time } : null; }
      else if (same) plan.live = same.live;
      if (plan && run.stun <= 0 && plan.i < plan.live) {
        const before = run.misses, e = Enemies.nearest(), p = plan, forgiven = run.forgive > 0;
        const want = e && Runes.needed(e), k = p.keys[p.i]; type(k); pressed++; p.i++; if (p.i >= p.live) doneGen.add(p.gen);
        if (e && want !== k && !forgiven) {
          const c = run.time - lastHurt < react + gap ? 'after a hurt' : e === p.e && e.gen !== p.gen ? 'same foe, new runes (splash)' : e === p.e ? 'out of step' : p.e.doomed || !Enemies.has(p.e) ? 'foe already finished (scorch/splash)' : e.type === 'fireball' ? 'fireball cut in' : e.hp < e.maxHp ? 'knocked-back foe returned' : 'overtaken';
          causes[c] = (causes[c] ?? 0) + 1; plan = null; doneGen.at.delete(p.gen);
        }
      }
      next = run.time + gap;
    }
    const h = run.hearts; tick();
    const now = Enemies.nearest();
    if (was && now !== was.e && was.progress > 0 && was.e.gen === was.gen && Enemies.has(was.e) && !was.e.doomed && run.hearts === h) { const c = now.type === 'fireball' && now.x > 4 ? 'fireball' : now.justBack > run.time - 0.1 ? 'knocked back' : 'overtaken'; thefts[c] = (thefts[c] ?? 0) + 1; }
    was = now && { e: now, gen: now.gen, progress: now.progress }; if (run.hearts < h) { lastHurt = run.time; hurts++; }
  }
  Runes.assign = assign;
  return { wave: run.wave, seconds: Math.round(run.time), pressed, misses: run.misses, hurts, longestCombo: run.longestCombo, thefts, causes };
}
function careful() {
  // At a fixed pace, so that tuning the game doesn't fail this.
  const misses = [], pace = { ...PACE };
  Object.assign(PACE, { count: n => 5 + n * 2, gap: n => 3.3 - n * 0.2, escortGap: () => 5, haste: () => 1, pause: () => 2.6 });
  for (const [react, gap] of [[0.2, 0.15], [0.25, 0.2], [0.3, 0.25]]) for (const seed of [1, 2, 3]) { random.reseed(seed); misses.push(bot(react, gap, 10).misses); }
  Object.assign(PACE, pace);
  check('a careful player is seldom made to fizzle (misses in ten waves, about 20 each before F1)', misses.reduce((a, b) => a + b) <= 36, misses);
}
// The music, rendered faster than it plays: `moment(t)` sets the run and the screen as they are t seconds in.
async function listen(seconds, moment) {
  const rate = 44100, context = new OfflineAudioContext(1, seconds * rate, rate), output = context.createGain(), real = Object.getOwnPropertyDescriptor(Sound, 'music');
  output.connect(context.destination); Object.defineProperty(Sound, 'music', { configurable: true, get: () => output });
  for (let t = 0; t < seconds; t += 1 / 30) context.suspend(t).then(() => { moment(t); Music.draw(); context.resume(); });
  const samples = (await context.startRendering()).getChannelData(0); Object.defineProperty(Sound, 'music', real);
  return (from, to) => { const part = samples.subarray(from * rate, to * rate); return { loud: Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length), peak: part.reduce((most, v) => Math.max(most, Math.abs(v)), 0) }; };
}
async function music() {
  // The page's own frames would play into the same music.
  renderer.setAnimationLoop(null); begin(1); random.reseed(1); const next = random(); random.reseed(1);
  const heard = await listen(49, t => { run.combo = t < 5 ? 0 : t < 10 ? 30 : t < 15 ? 0 : 20; Round.state = t < 43 ? 'playing' : 'over'; });
  const [first, full, lost] = [heard(0.5, 5), heard(5.5, 10), heard(10.5, 15)].map(({ loud }) => loud);
  check('music grows with the combo and falls back without it', first > 0.005 && full > first * 1.3 && lost < first * 1.2, [first, full, lost]);
  // Drum hits clicked about 30 seconds in, where their times round a certain way: hence the long listen.
  check('no clicks or clipping in the music', heard(0, 49).peak < 0.6, heard(0, 49).peak);
  const rest = heard(44, 44.15).loud, title = heard(44.5, 49).loud;
  check('after a run the music rests, then plays the theme in full', rest < first / 5 && title > first * 1.3, [rest, title]);
  // Every song: four bars' worth of chords at a time, a melody as long, and nothing that clashes with the runes' notes.
  const bad = Object.entries(SONGS).filter(([, { chords, melody, bass, kick, snare }]) => {
    const bars = chords.trim().split(/\s+/), tune = melody.trim().split(/\s+/);
    return bars.length % 4 || bars.some(name => !CHORDS[name]) || tune.length !== bars.length * 8 || tune.some(name => !/^([CDEGA][3-6]|-|\.)$/.test(name)) || [bass, kick, snare].some(line => line.length !== 16);
  }).map(([id]) => id);
  check('every song is well formed', bad.length === 0, bad);
  let peaks = []; for (const wave of [1, 5, 6]) { const all = await listen(30, () => { run.wave = wave; run.combo = 30; Round.state = 'playing'; }); peaks.push(all(0, 30).peak); }
  check('no song clips', peaks.every(peak => peak > 0.2 && peak < 0.6), peaks);
  check('music leaves the seed alone', random() === next, next);
}
const frames = n => new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); });
async function screens() {
  Waves.update = realWaves; Round.show('title'); Input.endFrame(); Input.dropStep();
  key('ShiftLeft'); await frames(3); key('Slash'); await frames(3); const s1 = Round.state;
  key('ShiftLeft'); await frames(3); const s2 = Round.state; key('Slash'); await frames(3); check('F6 ? closes Help', s1 === 'help' && Round.state === 'title', [s1, s2, Round.state]);
  // the fallen wizard is back behind Help and the daily screen
  const wiz = () => scene.children.find(m => Sprites.kinds.wizard.mats.includes(m.material) || m.material === Sprites.kinds.wizard.flash).visible;
  begin(); run.hearts = 1; foe('goblin', WIZARD_X + 1.31, 'UUU', { tag: 'A' }); tick(0.2); Waves.update = realWaves; await frames(3); const r = [Round.state, wiz()];
  key('Slash'); await frames(3); r.push(Round.state, wiz()); key('KeyX'); await frames(3); key('KeyT'); await frames(3); r.push(Round.state, wiz()); check('F8 fallen wizard stays gone', !r[1] && !r[3] && !r[5], r);
  key('Escape'); await frames(3);
  // midnight between opening the challenge's screen and starting it
  const RealDate = Date; let now = new RealDate(2026, 11, 10, 23, 59, 50).getTime();
  window.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
  key('KeyT'); await frames(3); const shown = document.querySelector('#twist .twist-name').textContent; now += 20000; key('Space'); await frames(3);
  check('F7 the challenge shown is the one played', shown === run.twist?.name, [shown, run.twist?.name, Round.daily]);
  // Help over a pause carries on drawing: rune bar, callouts
  key('Escape'); await frames(3); const bx = Round.state; Hud.callout('HELD', undefined, 0.2); Hud.draw(0, 0); key('Slash'); await frames(30); key('KeyX'); await frames(3); check('F8 Help over a pause draws nothing', bx === 'paused' && Round.state === 'paused' && +$('callout').style.opacity > 0, [bx, Round.state, $('callout').style.opacity]);
  window.Date = RealDate;
  // another window saved better ones meanwhile
  const at = k => 'omarchy-game:arrowmancer:' + k, stored = k => JSON.parse(localStorage.getItem(at(k))), put = (k, v) => localStorage.setItem(at(k), JSON.stringify(v));
  const end = (daily, score) => { Round.daily = daily; Round.show('playing'); Round.score = score; Round.end(false, {}); };
  put('best', 999999); end(0, 500000); check('F10 better best kept', stored('best') === 999999, stored('best'));
  end(0, 1000001); check('F10 new best still saved', stored('best') === 1000001, stored('best'));
  put('bestCombo', 500); resetRun(); run.bestCombo = 0; addCombo(); check('F10 better combo kept', stored('bestCombo') === 500, stored('bestCombo'));
  put('dailyBest', { day: 20300102, score: 5 }); end(20300101, 9); check('F10 newer day kept', stored('dailyBest').day === 20300102, stored('dailyBest'));
  end(20300102, 9); check('F10 same day improves', stored('dailyBest').score === 9, stored('dailyBest'));
  location.hash = 'day=20260131'; end(20260131, 50); check('F10 #day leaves the saved one alone', stored('dailyBest').day === 20300102, stored('dailyBest'));
}
(async () => { try { sync(); await screens(); careful(); await music(); out.push(failed ? `${failed} FAILED` : 'OK'); } catch (e) { out.push('ERROR ' + e.stack); } const p = document.createElement('pre'); p.id = 'OUT'; p.textContent = out.join('\n'); document.body.append(p); })();

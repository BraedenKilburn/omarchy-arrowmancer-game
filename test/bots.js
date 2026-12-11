'use strict';
// Simulated players for tuning, run by `test/run.sh bots`: how far each gets, over 15 runs. They press what
// they saw `react` seconds ago, a key every `gap` seconds, with a share of `typo`s, take relics at random
// and fire the Nova when pressed. A rough stand-in for people: compare settings with them, then play.
const CODE = { U:'ArrowUp', D:'ArrowDown', L:'ArrowLeft', R:'ArrowRight' }, STEP = 1/120;
const key = code => dispatchEvent(new KeyboardEvent('keydown', { code, bubbles:true }));
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(12345);
function play(seed, react, gap, typo) {
  random.reseed(seed); Round.prepare(0); Arrowmancer.reset(); Input.dropStep(); Round.show('playing');
  let gen = 0; const assign = Runes.assign; Runes.assign = e => { assign.call(Runes, e); e.gen = ++gen; };
  const held = new Map(); Relics.offer = cb => { const l = RELICS.filter(r => (held.get(r) ?? 0) < (r.max ?? 99) && (r.when?.() ?? true)); if (l.length < 2) return false; const r = l[Math.floor(rnd() * l.length)]; held.set(r, (held.get(r) ?? 0) + 1); r.take(run.perks); cb(r); return true; };
  const past = [], done = new Map(), isDone = g => run.time - (done.get(g) ?? -9) < react + 0.05; let plan = null, next = 0; const hurtAt = [];
  const look = () => Enemies.all.filter(e => !e.doomed && e.x < View.halfW - 0.6).sort((a, b) => a.x - b.x).map(e => ({ e, gen: e.gen, live: e.live, progress: e.progress, x: e.x, keys: e.seq.map((d, i) => e.cursed[i] ? OPPOSITE[d] : d) }));
  while (Round.playing && run.time < 1500) {
    past.push(look()); if (past.length > Math.round(react / STEP)) past.shift();
    if (run.time >= next) {
      const seen = past[0], same = plan && seen.find(s => s.gen === plan.gen), front = seen.find(s => !isDone(s.gen));
      if (run.mana >= 100 && (seen.length >= 5 || seen[0]?.x < -6)) key('Space');
      if (!plan || isDone(plan.gen) || run.time - plan.since > react && (!same || front !== same)) plan = front ? { ...front, i: front.progress, since: run.time } : null;
      else if (same) plan.live = same.live;
      let cursed = 0;
      if (plan && run.stun <= 0 && plan.i < plan.live) {
        const m = run.misses, k = rnd() < typo ? DIRS[Math.floor(rnd() * 4)] : plan.keys[plan.i]; cursed = plan.e.cursed[plan.i]; key(CODE[k]); plan.i++; if (plan.i >= plan.live) done.set(plan.gen, run.time);
        const before = run.misses; Input.duringStep(() => Arrowmancer.update(STEP)); if (run.misses > before) { done.delete(plan.gen); plan = null; }
      }
      next = run.time + gap * (0.8 + rnd() * 0.4) * (cursed ? 1.4 : 1);
    }
    const h = run.hearts; if (Round.playing) Input.duringStep(() => Arrowmancer.update(STEP)); if (run.hearts < h) hurtAt.push(run.wave);
  }
  Runes.assign = assign; return { wave: run.wave, min: run.time / 60, score: Round.score, first: hurtAt[0] };
}
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1], out = [];
try { for (const [label, r, g, t] of [['casual', .35, .34, .05], ['steady', .28, .25, .03], ['fast', .22, .17, .02]]) {
  const a = Array.from({ length: 15 }, (_, i) => play(i + 1, r, g, t));
  out.push(`${label}: dies on wave ${med(a.map(x => x.wave))} (${Math.min(...a.map(x => x.wave))}-${Math.max(...a.map(x => x.wave))}), first hurt wave ${med(a.map(x => x.first ?? 99))}, ${med(a.map(x => x.min)).toFixed(1)} min, score ${med(a.map(x => x.score))}`);
} out.push('OK'); } catch (e) { out.push(e.stack); }
const p = document.createElement('pre'); p.id = 'OUT'; p.textContent = out.join('\n'); document.body.append(p);

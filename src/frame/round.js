'use strict';
// Which screen is showing, and the score and best score of the round. A daily challenge is a round whose
// game is seeded with the date (`Round.daily`), and keeps a best score of its own for the day.

const Round = (() => {
  const SCREENS = ['title', 'daily', 'paused', 'over', 'help'];      // each the id of an element in index.html
  let best = saved.get('best', null), dailyBest = saved.get('dailyBest', null);   // dailyBest: { day, score }

  // The date where the player is, `ahead` days from now. #day=20260131 plays another day's challenge.
  function dateOf(ahead = 0) {
    const day = Number(launchParam('day')), now = new Date();
    return day ? new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100 + ahead)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead);
  }
  // The same as a number like 20260131.
  const today = ahead => { const d = dateOf(ahead); return (d.getFullYear() * 100 + d.getMonth() + 1) * 100 + d.getDate(); };
  const bestOn = day => dailyBest?.day === day ? dailyBest.score : null;
  const format = score => score === null ? '—' : formatScore(score);

  // Another window may have saved better ones since. With #day the day's best is only kept here, so that
  // trying another day's challenge doesn't wipe today's.
  function readBests() {
    best = saved.get('best', best);
    if (!launchParam('day')) dailyBest = saved.get('dailyBest', dailyBest);
  }

  function showBest(daily) {
    $('best').textContent = format(daily ? bestOn(daily) : best);
    $('best-label').textContent = daily ? 'TODAY' : 'BEST';
    const score = bestOn(today());
    $('daily-date').textContent = dateOf().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });
    $('daily-score').textContent = score === null ? 'Not played yet' : format(score);
    for (const element of document.querySelectorAll('.daily-best')) element.textContent = score === null ? '' : ` · best ${format(score)}`;
  }
  showBest(0);

  return {
    state: 'title',      // 'title', 'daily', 'playing', 'paused', 'help', 'over' or 'won'
    today,
    helpOver: 'title',   // the screen that Help was opened over
    score: 0,
    daily: 0,            // the day of the challenge being played, or 0 in an ordinary round

    get playing() { return this.state === 'playing'; },
    get waiting() { return this.state === 'title' || this.state === 'over' || this.state === 'won'; },   // for a round to start
    get paused() { return this.state === 'paused' || (this.state === 'help' && this.helpOver === 'paused'); },           // even with Help on top

    // Call before the game resets, which may seed itself from `daily`.
    prepare(daily) { this.daily = daily; showBest(daily); },

    show(next) {
      if (next === 'daily') showBest(this.daily);         // the day may have changed since
      if (next === 'help') this.helpOver = this.state;
      this.state = next;
      const visible = next === 'won' ? 'over' : next;
      for (const id of SCREENS) $(id).classList.toggle('show', id === visible);
    },

    // `stats` are [label, value] pairs to show on the end screen.
    end(won, { title, detail, stats = [] } = {}) {
      if (!this.playing) return;
      readBests();
      // A first round that scored nothing sets no best worth cheering.
      const { score, daily } = this, old = daily ? bestOn(daily) : best;
      const isBest = BEST_IS === 'lower' ? won && (old === null || score < old) : score > (old ?? 0);
      if (isBest && daily) {
        const newerSaved = dailyBest?.day > daily;         // this round began before midnight, another window's after
        dailyBest = { day: daily, score };
        if (!launchParam('day') && !newerSaved) saved.set('dailyBest', dailyBest);
      } else if (isBest) { best = score; saved.set('best', best); }
      showBest(daily);
      $('over-title').textContent = title ?? (won ? 'YOU WIN' : 'GAME OVER');
      $('over-detail').textContent = detail ?? `Score ${formatScore(this.score)}`;
      $('over-best').textContent = !isBest ? '' : daily ? 'Your best today!' : 'New best!';
      $('over-stats').replaceChildren(...stats.flatMap(pair => pair.map((text, i) => {
        const cell = document.createElement(i ? 'dd' : 'dt');
        cell.textContent = text;
        return cell;
      })));
      this.show(won ? 'won' : 'over');
    },
  };
})();

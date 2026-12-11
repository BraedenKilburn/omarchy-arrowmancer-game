'use strict';
// Which screen is showing, and the score and best score of the round.

const Round = (() => {
  const SCREENS = ['title', 'paused', 'over', 'help'];      // each the id of an element in index.html
  let best = saved.get('best', null);

  const showBest = () => { $('best').textContent = best === null ? '—' : formatScore(best); };
  showBest();

  return {
    state: 'title',      // 'title', 'playing', 'paused', 'help', 'over' or 'won'
    score: 0,

    get playing() { return this.state === 'playing'; },
    get waiting() { return this.state === 'title' || this.state === 'over' || this.state === 'won'; },   // for a round to start

    show(next) {
      this.state = next;
      const visible = next === 'won' ? 'over' : next;
      for (const id of SCREENS) $(id).classList.toggle('show', id === visible);
    },

    end(won, { title, detail } = {}) {
      if (!this.playing) return;
      // A first round that scored nothing sets no best worth cheering.
      const isBest = BEST_IS === 'lower' ? won && (best === null || this.score < best) : this.score > (best ?? 0);
      if (isBest) { best = this.score; saved.set('best', best); showBest(); }
      $('over-title').textContent = title ?? (won ? 'YOU WIN' : 'GAME OVER');
      $('over-detail').textContent = detail ?? `Score ${formatScore(this.score)}`;
      $('over-best').textContent = isBest ? 'New best!' : '';
      this.show(won ? 'won' : 'over');
    },
  };
})();

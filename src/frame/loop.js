'use strict';
// Runs a game: screens → fixed-step simulation → draw → render. `game` is an object with
//   build()         once, before anything else        reset()       start a fresh round
//   resized()       the window changed size           update(dt)    every rule, at a fixed 120 steps a second
//   themeChanged()  PALETTE changed; repaint          draw(dt)      animation only, once per screen frame
//
// The player can always get back to Game Vibes: Esc leaves from the title and end screens, Esc pauses
// a round, and Q leaves from the pause screen. Keep it so.

function runGame(game) {
  const STEP = 1 / 120, MAX_STEPS = 12;
  const clock = new THREE.Clock();
  let accumulator = 0, helpFrom = 'title';

  const canLeave = history.length > 1;                   // Game Vibes opened the game
  for (const line of document.querySelectorAll('.leave')) line.hidden = !canLeave;

  function startRound() {
    game.reset();
    Input.dropStep();                                    // the key that started the round is not its first move
    Round.show('playing');
    Sound.tone(440, 0.12, 'square', 880);
  }

  function simulate(dt) {
    accumulator += dt;
    for (let steps = 0; accumulator >= STEP && steps < MAX_STEPS && Round.playing; steps++) {
      Input.duringStep(() => game.update(STEP));
      accumulator -= STEP;
    }
  }

  function runScreens(dt) {
    if (Round.state === 'help') {
      if (Input.anyKey()) Round.show(helpFrom);
    } else if (Input.wasPressed('help') && !Round.playing) {
      helpFrom = Round.state;
      Round.show('help');
    } else if (Round.waiting) {
      if (Input.wasPressed('pause') && canLeave) history.back();
      else if (Input.wasPressed('action') || Input.wasClicked(0)) startRound();
    } else if (Round.state === 'paused') {
      if (Input.wasPressed('pause')) Round.show('playing');
      else if (Input.wasPressed('leave') && canLeave) history.back();
    } else if (Input.wasPressed('pause')) {
      Round.show('paused');
    } else {
      simulate(dt);
    }
  }

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.1);          // a hidden window must not leap ahead
    if (Input.wasPressed('mute')) Sound.toggleMute();
    runScreens(dt);
    if (!Round.playing) { accumulator = 0; Input.dropStep(); }
    Input.endFrame();

    game.draw(dt);
    $('score').textContent = formatScore(Round.score);
    renderStage(dt);
  }

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    game.resized();
  });
  // Game Vibes Studio sends the new theme when the desktop's theme changes; repaint in place, so a
  // run in progress carries on in the new colours.
  addEventListener('vibes:palette', event => {
    if (!updatePalette(event.detail)) return;
    scene.background.set(PALETTE.background);
    game.themeChanged();
  });

  game.build();
  game.resized();
  game.reset();
  renderer.setAnimationLoop(frame);
}

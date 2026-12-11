'use strict';
// Runs a game: screens → fixed-step simulation → draw → render. `game` is an object with
//   build()         once, before anything else        reset()       start a fresh round
//   resized()       the window changed size           update(dt)    every rule, at a fixed 120 steps a second
//   themeChanged()  PALETTE changed; repaint          draw(dt)      animation only, once per screen frame
//   describeDaily(day, nextDay)   optional: says what the day's challenge is, on its screen
//
// The player can always get back to Game Vibes: Esc leaves from the title and end screens, Esc pauses
// a round, and Q leaves from the pause screen. Keep it so. On the website there is nowhere to go back to.

function runGame(game) {
  const STEP = 1 / 120, MAX_STEPS = 12;
  const clock = new THREE.Clock();
  let accumulator = 0, dailyFrom = 'title', dailyDay = 0;   // dailyDay: whose challenge the screen describes

  const canLeave = !ON_WEBSITE && history.length > 1;    // Game Vibes opened the game
  for (const line of document.querySelectorAll('.leave')) line.hidden = !canLeave;

  function describeDaily() {
    dailyDay = Round.today();
    game.describeDaily?.(dailyDay, Round.today(1));
  }

  // `daily` is the day of the challenge to play: the one described, even if midnight has passed since.
  function startRound(daily = 0) {
    Round.prepare(daily);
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
      if (Input.anyKey()) Round.show(Round.helpOver);
    } else if (Input.wasPressed('help') && !Round.playing) {
      Round.show('help');
    } else if (Round.waiting) {
      if (Input.wasPressed('pause') && canLeave) history.back();
      else if (Input.wasPressed('action') || Input.wasClicked(0)) startRound();
      else if (Input.wasPressed('daily')) { dailyFrom = Round.state; describeDaily(); Round.show('daily'); }
    } else if (Round.state === 'daily') {
      if (Input.wasPressed('pause')) Round.show(dailyFrom);
      else if (Input.wasPressed('action') || Input.wasClicked(0)) startRound(dailyDay);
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
    if (Input.wasPressed('music')) Sound.toggleMusic();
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
  // Repaint in place, so a run in progress carries on in the new colours.
  function changeTheme(palette) {
    if (!updatePalette(palette)) return;
    scene.background.set(PALETTE.background);
    game.themeChanged();
  }
  // Game Vibes Studio sends the new theme when the desktop's theme changes.
  addEventListener('vibes:palette', event => changeTheme(event.detail));
  if (ON_WEBSITE) prefersLight.addEventListener('change', () => changeTheme(websitePalette()));

  game.build();
  game.resized();
  game.reset();
  describeDaily();
  renderer.setAnimationLoop(frame);
}

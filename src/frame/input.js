'use strict';
// Keys and mouse buttons. isHeld() is what is down now. wasPressed() is what went down since it was
// last asked: once per frame for the screens, and once per simulation step inside update(), so a press
// is never lost or doubled. wasClicked(button) is the same for the mouse (0 left, 1 middle, 2 right).

const ACTIONS = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  action: ['Space', 'Enter'], pause: ['Escape', 'KeyP'], leave: ['KeyQ'], mute: ['KeyM'], music: ['KeyN'], help: ['Slash'], daily: ['KeyT'],
};

const Input = (() => {
  const held = new Set();
  const frame = { keys: new Set(), clicks: new Set() };   // since the last frame
  const step = { keys: new Set(), clicks: new Set() };    // since the last simulation step
  let current = frame;

  const clear = ({ keys, clicks }) => { keys.clear(); clicks.clear(); };

  addEventListener('keydown', event => {
    if (Object.values(ACTIONS).flat().includes(event.code)) event.preventDefault();
    const moving = ['left', 'right', 'up', 'down'].some(action => ACTIONS[action].includes(event.code));
    if (!event.repeat || (KEY_REPEAT && moving)) { frame.keys.add(event.code); step.keys.add(event.code); }
    held.add(event.code);
    Sound.unlock();
  });
  addEventListener('keyup', event => held.delete(event.code));
  addEventListener('blur', () => held.clear());

  renderer.domElement.addEventListener('pointerdown', event => { frame.clicks.add(event.button); step.clicks.add(event.button); Sound.unlock(); });
  renderer.domElement.addEventListener('contextmenu', event => event.preventDefault());
  document.addEventListener('mousedown', event => { if (event.target.closest('button')) event.preventDefault(); });  // a clicked button must not keep focus for Space

  Sound.unlock();                                         // some browsers allow sound at once, such as after a click on the page before

  return {
    isHeld: action => ACTIONS[action].some(code => held.has(code)),
    wasPressed: action => ACTIONS[action].some(code => current.keys.has(code)),
    wasClicked: (button = 0) => current.clicks.has(button),

    // For the loop alone.
    anyKey: () => [...frame.keys].some(code => !/^(Shift|Control|Alt|Meta|CapsLock)/.test(code)),   // the Shift of a ? is not a key of its own
    duringStep(run) {
      current = step;
      run();
      current = frame;
      clear(step);
    },
    dropStep: () => clear(step),
    endFrame: () => clear(frame),
  };
})();

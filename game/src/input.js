// Keyboard and mouse input. Held keys steer; one-shot presses (gather,
// eat, craft, sleep, pause, mute) queue as flags and are taken once by the
// loop, so a press between two frames is never lost or counted twice. The
// mouse aims the survivor's swing and gathers with a click.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CRAFT_MENU = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const CRAFT_MENU = new Set(['KeyB', 'KeyC']);
const MUTE = new Set(['KeyM']);
const SLEEP = new Set(['KeyZ']);
const EAT_BERRY = new Set(['Digit1']);
const EAT_MUSHROOM = new Set(['Digit2']);
const EAT_MEAT = new Set(['Digit3']);
const CRAFT_KEYS = new Map([
  ['Digit4', 'axe'],
  ['Digit5', 'torch'],
  ['Digit6', 'campfire'],
  ['Digit7', 'shelter'],
  ['Digit8', 'snare'],
  ['Digit9', 'beacon'],
]);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let sprint = false;
  let actions = 0;
  let swingQueued = false;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let eatQueued = null;
  let craftQueued = null;
  let sleepQueued = false;

  function keydown(event) {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (SPRINT.has(event.code)) sprint = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (CRAFT_MENU.has(event.code)) { if (!event.repeat) actions |= ACTION_CRAFT_MENU; }
    else if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (SLEEP.has(event.code)) { if (!event.repeat) sleepQueued = true; }
    else if (EAT_BERRY.has(event.code)) { if (!event.repeat) eatQueued = 'berry'; }
    else if (EAT_MUSHROOM.has(event.code)) { if (!event.repeat) eatQueued = 'mushroom'; }
    else if (EAT_MEAT.has(event.code)) { if (!event.repeat) eatQueued = 'meat'; }
    else if (CRAFT_KEYS.has(event.code)) { if (!event.repeat) craftQueued = CRAFT_KEYS.get(event.code); }
    else return;
    event.preventDefault();
  }

  function keyup(event) {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (SPRINT.has(event.code)) sprint = false;
  }

  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', () => {
    left = false; right = false; up = false; down = false; sprint = false; mouseDown = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
    mouseDown = true;
    swingQueued = true;
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    move() {
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    isSprinting() { return sprint; },
    mouse() { return { x: mouseX, y: mouseY, down: mouseDown }; },
    takeSwing() {
      const value = swingQueued;
      swingQueued = false;
      return value;
    },
    takeEat() {
      const value = eatQueued;
      eatQueued = null;
      return value;
    },
    takeCraft() {
      const value = craftQueued;
      craftQueued = null;
      return value;
    },
    takeSleep() {
      const value = sleepQueued;
      sleepQueued = false;
      return value;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

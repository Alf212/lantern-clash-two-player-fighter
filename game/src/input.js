// input.js — keyboard (and mouse buttons) for both players.
// One job: turn raw key events into per-player intents the game loop reads.
// P1: A/D move, W jump, S block, F jab, G heavy, H uppercut, J special.
// P2: Arrows move/jump/block, , jab, . heavy, / uppercut, Right Shift special.

const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  jab: ['KeyF'],
  heavy: ['KeyG'],
  uppercut: ['KeyH'],
  special: ['KeyJ'],
};

const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  jab: ['Comma'],
  heavy: ['Period'],
  uppercut: ['Slash'],
  special: ['ShiftRight'],
};

function emptyIntent() {
  return {
    left: false,
    right: false,
    jump: false,
    block: false,
    jab: false,
    heavy: false,
    uppercut: false,
    special: false,
  };
}

export function createInput() {
  const held = new Set();
  const pressed = { p1: emptyIntent(), p2: emptyIntent() };
  const heldIntent = { p1: emptyIntent(), p2: emptyIntent() };

  function refreshHeldIntent() {
    for (const [player, map] of [
      ['p1', P1_KEYS],
      ['p2', P2_KEYS],
    ]) {
      for (const [action, codes] of Object.entries(map)) {
        heldIntent[player][action] = codes.some((code) => held.has(code));
      }
    }
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    refreshHeldIntent();
    for (const [player, map] of [
      ['p1', P1_KEYS],
      ['p2', P2_KEYS],
    ]) {
      for (const [action, codes] of Object.entries(map)) {
        if (codes.includes(event.code)) pressed[player][action] = true;
      }
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
    refreshHeldIntent();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    // Held directions/buttons, read every frame.
    held: heldIntent,
    // Edge-triggered presses, consumed once per frame by the game loop.
    pressed,
    consumePressed() {
      const snapshot = {
        p1: { ...pressed.p1 },
        p2: { ...pressed.p2 },
      };
      pressed.p1 = emptyIntent();
      pressed.p2 = emptyIntent();
      return snapshot;
    },
    // Mouse / touch buttons on the title and KO screens call these.
    pressAction(player, action) {
      pressed[player][action] = true;
    },
    setHeld(player, action, value) {
      heldIntent[player][action] = value;
    },
  };
}

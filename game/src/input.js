// input.js — keyboard and mouse, one clear job: turn presses into
// the intent world.js consumes (move, pass, shoot, sprint, restart).

export function createInput() {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false,
    passQueued: false,
    shootQueued: false,
    aimX: null, aimY: null,
    restartQueued: false,
    anyKey: false,
  };
  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  window.addEventListener('keydown', (e) => {
    input.anyKey = true;
    const dir = keyMap[e.code];
    if (dir) {
      input[dir] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'Space' || e.code === 'KeyX') {
      if (!e.repeat) input.passQueued = true;
      e.preventDefault();
    }
    if (e.code === 'KeyZ' || e.code === 'KeyJ') {
      if (!e.repeat) input.shootQueued = true;
      e.preventDefault();
    }
    if (e.code === 'KeyR') {
      if (!e.repeat) input.restartQueued = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    const dir = keyMap[e.code];
    if (dir) input[dir] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.sprint = false;
  });
  return input;
}

// Mouse: click on the pitch to shoot toward that spot; click the
// restart banner at full time to play again.
export function attachMouse(canvas, input, onRestart) {
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    input.aimX = x;
    input.aimY = y;
    input.shootQueued = true;
    if (onRestart) onRestart(x, y);
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.aimX = (e.clientX - rect.left) * scaleX;
    input.aimY = (e.clientY - rect.top) * scaleY;
  });
}

// Headless play-test driver: a tiny bot that plays as the human side,
// used by main.js only when ?bot=1 is set.
export function createBotInput() {
  return {
    up: false, down: false, left: false, right: false,
    sprint: false,
    passQueued: false,
    shootQueued: false,
    aimX: null, aimY: null,
    restartQueued: false,
    anyKey: true,
  };
}

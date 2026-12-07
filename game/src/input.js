// Starlight Surveyor: hands on the ship. Keyboard thrust and turning, mouse
// clicks that set an autopilot target, and the few keys the screens need.
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    click: null, enter: false, restart: false, pause: false,
  };
  const keys = new Set();
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (event) => {
    if (KEYMAP[event.code] !== undefined) {
      keys.add(event.code);
      event.preventDefault();
    }
    if (event.code === 'Enter') input.enter = true;
    if (event.code === 'KeyR') input.restart = true;
    if (event.code === 'KeyP') input.pause = !input.pause;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  input.read = () => {
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    return input;
  };
  return input;
}

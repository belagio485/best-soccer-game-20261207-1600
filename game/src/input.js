// input.js — one job: keyboard and mouse state, with edge detection.
// The match engine reads this, never the DOM directly, so tests and demo
// shots can drive the same interface with scripted input.
export function createInput() {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };
  const api = {
    keys, mouse,
    isDown(code) { return keys.has(code); },
    wasPressed(code) { return pressed.has(code); },
    // Movement vector from WASD or arrows, normalised.
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    endFrame() { pressed.clear(); mouse.clicked = false; },
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        if (!e.repeat) pressed.add(e.code);
        keys.add(e.code);
      });
      window.addEventListener('keyup', (e) => keys.delete(e.code));
      window.addEventListener('blur', () => keys.clear());
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
        mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      });
      canvas.addEventListener('mousedown', (e) => {
        mouse.down = true; mouse.clicked = true;
        const r = canvas.getBoundingClientRect();
        mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
        mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      });
      window.addEventListener('mouseup', () => { mouse.down = false; });
    },
  };
  return api;
}

// Scripted input for demo shots and headless tests: same shape as createInput.
export function scriptedInput() {
  const keys = new Set();
  return {
    keys,
    mouse: { x: 0, y: 0, clicked: false, down: false },
    isDown(code) { return keys.has(code); },
    wasPressed(code) { return keys.has(code); },
    moveVector() { return { x: 0, y: 0 }; },
    endFrame() {},
    press(code) { keys.add(code); },
    release(code) { keys.delete(code); },
    click(x, y) { this.mouse.x = x; this.mouse.y = y; this.mouse.clicked = true; },
  };
}

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const STEER_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD']);
const PITCH_KEYS = new Set(['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS']);
const THROTTLE_UP = new Set(['KeyE', 'Equal']);
const THROTTLE_DOWN = new Set(['KeyQ', 'Minus']);

export function createInput(canvas) {
  const keys = new Set();
  let pointer = null;
  let actions = 0;
  window.addEventListener('keydown', (event) => {
    if (STEER_KEYS.has(event.code) || PITCH_KEYS.has(event.code) || THROTTLE_UP.has(event.code) || THROTTLE_DOWN.has(event.code)) {
      keys.add(event.code); event.preventDefault(); return;
    }
    if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM; event.preventDefault(); return;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_PAUSE; event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (event) => { actions |= ACTION_CONFIRM; pointer = { x: event.clientX, y: event.clientY }; });
  canvas.addEventListener('pointermove', (event) => { pointer = { x: event.clientX, y: event.clientY }; });
  canvas.addEventListener('pointerleave', () => { pointer = null; });
  return {
    axes(width, height) {
      let steer = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      let pitch = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
      // Held keyboard axes take priority independently, even with the mouse on the canvas.
      if (pointer) {
        if (![...STEER_KEYS].some((key) => keys.has(key))) steer = Math.max(-1, Math.min(1, (pointer.x - width / 2) / (width * 0.25)));
        if (![...PITCH_KEYS].some((key) => keys.has(key))) pitch = Math.max(-1, Math.min(1, (height * 0.68 - pointer.y) / (height * 0.28)));
      }
      const throttleDelta = (keys.has('KeyE') || keys.has('Equal') ? 1 : 0) - (keys.has('KeyQ') || keys.has('Minus') ? 1 : 0);
      return { steer, pitch, throttleDelta };
    },
    takeActions() { const pending = actions; actions = 0; return pending; },
  };
}

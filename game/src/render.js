import { drawSky, drawTerrain, drawGate, drawPlane } from './terrain-render.js';
import { drawHud, drawOverlay } from './hud.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { width: 0, height: 0, ratio: 1 };
  function resize() {
    view.ratio = Math.min(devicePixelRatio || 1, 2);
    view.width = innerWidth; view.height = innerHeight;
    canvas.width = Math.round(view.width * view.ratio); canvas.height = Math.round(view.height * view.ratio);
  }
  window.addEventListener('resize', resize);
  resize();
  return {
    view,
    draw(state) {
      const { width, height, ratio } = view;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height); ctx.save();
      // Shake uses simulation time, so frozen staging scenes remain pixel stable.
      if (state.shake) ctx.translate(Math.sin(state.elapsed * 93) * state.shake * 0.5, Math.cos(state.elapsed * 117) * state.shake * 0.5);
      drawSky(ctx, width, height, state); drawTerrain(ctx, width, height, state);
      state.gates.slice().sort((left, right) => right.z - left.z).forEach((gate) => drawGate(ctx, width, height, state, gate));
      drawPlane(ctx, width, height, state); ctx.restore();
      if (state.screen !== 'title') drawHud(ctx, width, height, state);
      if (state.flash) { ctx.fillStyle = `rgba(255,180,124,${state.flash * 0.45})`; ctx.fillRect(0, 0, width, height); }
      drawOverlay(ctx, width, height, state);
    },
  };
}

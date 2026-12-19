import { PALETTE, TAU } from './config.js';
import { clamp } from './flight-model.js';

function poly(ctx, points, fill, stroke) {
  ctx.beginPath(); points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function line(ctx, points, color, width = 1) {
  ctx.beginPath(); points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}

export function drawSky(ctx, width, height, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height * 0.69);
  gradient.addColorStop(0, PALETTE.skyTop); gradient.addColorStop(0.5, PALETTE.skyMid); gradient.addColorStop(1, PALETTE.skyHorizon);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
  const sunX = width * 0.72 - state.x * width * 0.03, sunY = height * 0.235;
  const halo = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, height * 0.16);
  halo.addColorStop(0, '#ffe1b2aa'); halo.addColorStop(1, '#ffd89c00');
  ctx.fillStyle = halo; ctx.fillRect(sunX - height * 0.17, sunY - height * 0.17, height * 0.34, height * 0.34);
  ctx.fillStyle = '#ffe0ac'; ctx.beginPath(); ctx.arc(sunX, sunY, height * 0.027, 0, TAU); ctx.fill();
  for (let layer = 0; layer < 3; layer++) {
    const y = height * (0.46 + layer * 0.055), seed = layer * 133;
    ctx.beginPath(); ctx.moveTo(0, height * 0.62);
    for (let x = -30; x <= width + 50; x += Math.max(22, width / 31)) {
      const value = Math.sin(x * 0.014 + seed) * height * (0.035 + layer * 0.012) + Math.sin(x * 0.037 + seed * 2) * height * 0.018;
      ctx.lineTo(x, y - value);
    }
    ctx.lineTo(width, height * 0.66); ctx.lineTo(0, height * 0.66); ctx.closePath();
    ctx.fillStyle = ['#344e55', '#263f46', '#19343d'][layer]; ctx.fill();
  }
}

export function drawTerrain(ctx, width, height, state) {
  const horizon = height * 0.57;
  const gradient = ctx.createLinearGradient(0, horizon, 0, height);
  gradient.addColorStop(0, PALETTE.ocean); gradient.addColorStop(1, PALETTE.oceanDeep);
  ctx.fillStyle = gradient; ctx.fillRect(0, horizon, width, height - horizon);
  ctx.save(); ctx.translate(width / 2 + state.x * width * 0.14, horizon); ctx.rotate(state.bank * 0.035);
  for (let index = 0; index < 55; index++) {
    const y = (index * 67 + state.elapsed * 32) % Math.max(1, height * 0.48);
    const x = ((index * 137 + Math.sin(index * 8) * 100) % width) - width / 2;
    ctx.globalAlpha = 0.05 + (index % 4) * 0.012; ctx.fillStyle = '#d4e6c5'; ctx.fillRect(x, y, 8 + (index % 7) * 3, 1);
  }
  ctx.globalAlpha = 1;
  for (let index = 0; index < 7; index++) {
    const depth = ((index * 163 + state.elapsed * state.speed * 0.78) % 1150) / 1150;
    const scale = 0.18 + depth * 1.6;
    const offsetX = Math.sin(index * 18.4 + state.elapsed * 0.055) * width * 0.38;
    const offsetY = height * 0.08 + depth * height * 0.44;
    ctx.save(); ctx.translate(offsetX, offsetY); ctx.scale(scale, scale * 0.62);
    const radius = 95 + (index % 3) * 30;
    ctx.beginPath();
    for (let angle = 0; angle <= TAU + 0.1; angle += 0.14) {
      const wobble = 1 + Math.sin(angle * 3 + index) * 0.17 + Math.sin(angle * 7 + index * 0.8) * 0.07;
      const px = Math.cos(angle) * radius * wobble, py = Math.sin(angle) * radius * wobble * 0.56;
      if (!angle) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = index % 2 ? PALETTE.island : '#527966'; ctx.fill();
    ctx.strokeStyle = '#a3a877'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-10, -8, radius * 0.38, radius * 0.2, -0.3, 0, TAU); ctx.fillStyle = PALETTE.islandLight; ctx.fill();
    ctx.restore();
  }
  const runwayY = height * 0.21 + Math.sin(state.elapsed * 0.5) * 2;
  poly(ctx, [[-width * 0.022, runwayY], [width * 0.022, runwayY], [width * 0.13, height * 0.48], [-width * 0.13, height * 0.48]], '#aab6a066');
  line(ctx, [[-width * 0.004, runwayY + 5], [-width * 0.052, height * 0.48]], '#ffedb866', 2);
  line(ctx, [[width * 0.004, runwayY + 5], [width * 0.052, height * 0.48]], '#ffedb866', 2);
  ctx.restore();
}

export function drawGate(ctx, width, height, state, gate) {
  const depth = clamp(500 / gate.z, 0, 2.4), scale = depth * height * 0.16;
  if (depth > 2.3) return;
  const centerX = width / 2 + (gate.x - state.x) * width * 0.64 * depth;
  const centerY = height * 0.5 + state.pitch * 0.035 * height + height * 0.03 * depth;
  ctx.save(); ctx.translate(centerX, centerY); ctx.rotate((gate.x - state.x) * 0.15 - state.bank * 0.018);
  ctx.shadowBlur = 24 * depth; ctx.shadowColor = '#ffb86b'; ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = Math.max(1.4, 5 * depth);
  ctx.beginPath(); ctx.ellipse(0, 0, scale * 0.67, scale, 0, 0, TAU); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = '#ff956b99'; ctx.lineWidth = Math.max(1, 1.5 * depth);
  ctx.beginPath(); ctx.ellipse(0, 0, scale * 0.55, scale * 0.86, 0, 0, TAU); ctx.stroke(); ctx.restore();
}

export function drawPlane(ctx, width, height, state) {
  ctx.save(); ctx.translate(width * 0.5 + state.bank * width * 0.001, height * 0.78 + state.pitch * height * 0.012); ctx.rotate(state.bank * 0.012);
  ctx.shadowColor = '#06131a'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
  poly(ctx, [[-width * 0.12, 8], [-width * 0.025, -4], [-width * 0.012, -28], [0, -36], [width * 0.012, -28], [width * 0.025, -4], [width * 0.12, 8], [width * 0.11, 15], [width * 0.018, 6], [width * 0.012, 18], [-width * 0.012, 18], [-width * 0.018, 6], [-width * 0.11, 15]], '#d9e2d8', '#fff1ce');
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  poly(ctx, [[-width * 0.045, 6], [0, -21], [width * 0.045, 6], [width * 0.025, 8], [0, -2], [-width * 0.025, 8]], '#567b7e');
  line(ctx, [[-width * 0.11, 12], [-width * 0.025, 4], [0, 7], [width * 0.025, 4], [width * 0.11, 12]], '#c78468', 2);
  ctx.restore();
}

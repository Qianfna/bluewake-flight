import { PALETTE, TAU } from './config.js';
import { clamp, flightRating } from './flight-model.js';
import { gateBearing, nextGate } from './gates.js';

export function label(ctx, value, x, y, size, color = PALETTE.paper, align = 'left', weight = 500) {
  ctx.font = `${weight} ${size}px ui-sans-serif,system-ui`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(value, x, y);
}
export function panel(ctx, x, y, width, height) {
  ctx.fillStyle = '#0b2029bb'; ctx.strokeStyle = '#dce8d822'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x, y, width, height, 12); ctx.fill(); ctx.stroke();
}

export function drawCompass(ctx, width, height, state, scale) {
  const center = width / 2, top = 100 * scale, span = 244 * scale;
  panel(ctx, center - span / 2, top, span, 46 * scale);
  ctx.save(); ctx.beginPath(); ctx.rect(center - span / 2 + 4, top, span - 8, 46 * scale); ctx.clip();
  const cardinal = ['N', 'E', 'S', 'W'];
  for (let bearing = Math.floor(state.heading / 15) * 15 - 60; bearing <= state.heading + 60; bearing += 15) {
    const normalized = (bearing + 360) % 360;
    const x = center + (bearing - state.heading) * 2.5 * scale;
    ctx.fillStyle = '#adc4ba'; ctx.fillRect(x, top + 6 * scale, 1, 7 * scale);
    label(ctx, normalized % 90 === 0 ? cardinal[normalized / 90] : String(normalized).padStart(3, '0'), x, top + 25 * scale, 9 * scale, '#adc4ba', 'center', 600);
  }
  ctx.restore();
  const delta = gateBearing(state), marker = center + clamp(delta, -44, 44) * 2.5 * scale;
  ctx.fillStyle = PALETTE.amber; ctx.beginPath(); ctx.moveTo(marker, top + 27 * scale); ctx.lineTo(marker - 4 * scale, top + 34 * scale); ctx.lineTo(marker + 4 * scale, top + 34 * scale); ctx.closePath(); ctx.fill();
  const gate = nextGate(state);
  label(ctx, gate ? `NEXT GATE  ${Math.round(gate.z)}m  ${delta < -3 ? '←' : delta > 3 ? '→' : '↑'}` : 'ROUTE CLEAR', center, top + 41 * scale, 8 * scale, PALETTE.amber, 'center', 700);
}

export function drawHud(ctx, width, height, state) {
  const scale = Math.min(width / 1100, height / 700), pad = 30 * scale;
  panel(ctx, pad, pad, 220 * scale, 80 * scale);
  label(ctx, 'ALTITUDE', pad + 17 * scale, pad + 24 * scale, 10 * scale, PALETTE.muted, 'left', 700);
  label(ctx, `${Math.round(state.alt).toLocaleString('en-US')} ft`, pad + 17 * scale, pad + 57 * scale, 26 * scale, '#edf5e8', 'left', 600);
  panel(ctx, width - pad - 220 * scale, pad, 220 * scale, 80 * scale);
  label(ctx, 'AIRSPEED', width - pad - 203 * scale, pad + 24 * scale, 10 * scale, PALETTE.muted, 'left', 700);
  label(ctx, `${Math.round(state.speed)} kt`, width - pad - 203 * scale, pad + 57 * scale, 26 * scale, '#edf5e8', 'left', 600);
  panel(ctx, width / 2 - 82 * scale, pad, 164 * scale, 57 * scale);
  label(ctx, 'HDG', width / 2, pad + 19 * scale, 9 * scale, PALETTE.muted, 'center', 700);
  label(ctx, `${String(Math.round(state.heading) % 360).padStart(3, '0')}°`, width / 2, pad + 43 * scale, 22 * scale, '#edf5e8', 'center', 650);
  drawCompass(ctx, width, height, state, scale);
  label(ctx, 'BLUEWAKE / LAST LIGHT', pad, height - 26 * scale, 10 * scale, '#c2d2c4', 'left', 700);
  label(ctx, `GATES ${String(state.score).padStart(2, '0')}   •   ${state.points} PTS   •   ${state.multiplier}×`, width / 2, height - 26 * scale, 11 * scale, '#ffd49a', 'center', 700);
  label(ctx, `TIME  ${Math.ceil(state.time)}s`, width - pad, height - 26 * scale, 11 * scale, '#c2d2c4', 'right', 700);

  ctx.save(); ctx.translate(width / 2, height * 0.59); ctx.rotate(-state.bank * 0.018);
  for (let index = -2; index <= 2; index++) {
    if (!index) continue;
    const y = index * 17 * scale + state.pitch * 0.08;
    ctx.strokeStyle = '#e6efdd88'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-25 * scale, y); ctx.lineTo(25 * scale, y); ctx.stroke();
  }
  ctx.strokeStyle = '#ffc980'; ctx.lineWidth = 2; ctx.beginPath();
  ctx.moveTo(-37 * scale, 0); ctx.lineTo(-12 * scale, 0); ctx.moveTo(12 * scale, 0); ctx.lineTo(37 * scale, 0); ctx.stroke(); ctx.restore();
  for (let index = 0; index < 3; index++) {
    ctx.fillStyle = index < 3 - state.damage ? PALETTE.amber : '#496069';
    ctx.beginPath(); ctx.arc(width - pad + (index - 2) * 13 * scale, pad + 111 * scale, 4 * scale, 0, TAU); ctx.fill();
  }
  label(ctx, 'AIRFRAME', width - pad - 48 * scale, pad + 115 * scale, 8 * scale, '#a9c0b9', 'right', 650);
  const wind = Math.round(Math.abs(state.wind) * 320);
  label(ctx, `CROSSWIND ${state.wind < 0 ? '←' : '→'} ${wind} kt`, pad, pad + 113 * scale, 10 * scale, '#d2ded4', 'left', 650);
  const throttle = state.throttle < 0.35 ? 'IDLE' : state.throttle < 0.8 ? 'CRUISE' : 'BOOST';
  label(ctx, `${throttle}  ${Math.round(state.throttle * 100)}%  /  Q −   E +`, pad, pad + 136 * scale, 9 * scale, PALETTE.amber, 'left', 650);
  label(ctx, 'P / ESC PAUSE', width - pad, height - 48 * scale, 9 * scale, PALETTE.muted, 'right', 600);
  if (state.feedbackTime > 0) label(ctx, state.feedback, width / 2, height * 0.41, 13 * scale, PALETTE.amber, 'center', 750);
  if (state.stall) label(ctx, 'STALL — INCREASE THROTTLE / E', width / 2, height * 0.47, 16 * scale, '#ff9b7a', 'center', 800);
  else if (state.alt < 1400) label(ctx, 'TERRAIN — CLIMB / W', width / 2, height * 0.47, 16 * scale, '#ff9b7a', 'center', 800);
}

function overlay(ctx, width, height, title, subtitle, lines, button, best) {
  ctx.fillStyle = '#07151aab'; ctx.fillRect(0, 0, width, height);
  const scale = Math.min(width / 1000, height / 680), center = width / 2, top = height * 0.23;
  label(ctx, 'FIELD NOTE  07  /  PACIFIC ISLES', center, top, 10 * scale, '#f1bf8b', 'center', 750);
  label(ctx, title, center, top + 66 * scale, Math.min(62 * scale, width * 0.085), PALETTE.paper, 'center', 750);
  label(ctx, subtitle, center, top + 101 * scale, 14 * scale, '#bfd3c9', 'center', 450);
  lines.forEach((value, index) => label(ctx, value, center, top + 145 * scale + index * 24 * scale, 12 * scale, '#d2ded4', 'center', 500));
  panel(ctx, center - 145 * scale, top + 257 * scale, 290 * scale, 45 * scale);
  label(ctx, button, center, top + 285 * scale, 12 * scale, '#ffe0a9', 'center', 750);
  label(ctx, `BEST FLIGHT  ${best} GATES`, center, top + 325 * scale, 10 * scale, '#8ca8a3', 'center', 650);
}

export function drawOverlay(ctx, width, height, state) {
  if (state.screen === 'title') {
    overlay(ctx, width, height, 'BLUEWAKE', 'THE LAST LIGHT RUN', [
      'A lone trainer. Volcanic islands. One final window of light.',
      'Thread amber gates. Build a streak. Read the crosswind.',
      'A / D or ← / → steer · W / S pitch · Q / E throttle',
      'Mouse: move to steer + pitch · P / Esc pause',
    ], 'CLICK OR PRESS ENTER TO FLY', state.best);
  } else if (state.screen === 'paused') {
    overlay(ctx, width, height, 'HOLD POSITION', 'The clock and the crosswind are on hold.', [
      'Your gate sequence is waiting beyond the clouds.',
      'P / Esc, Enter or click to resume your flight.',
    ], 'PRESS P TO RESUME', state.best);
  } else if (state.screen === 'over') {
    const subtitle = state.endReason === 'sunset' ? 'The sun slipped beneath the horizon.' : 'The island took your wings.';
    overlay(ctx, width, height, 'FLIGHT ENDED', subtitle, [
      `${state.score} GATES  /  ${state.points} POINTS  /  ${flightRating(state)}`,
      `BEST STREAK ${state.maxCombo}  /  FLIGHT TIME ${state.elapsed.toFixed(1)}s`,
      'A fresh route is waiting beyond the clouds.',
    ], 'CLICK OR ENTER TO RE-FLY', state.best);
  }
}

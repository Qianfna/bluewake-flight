import { BEST_KEY, FLIGHT } from './config.js';
import { createRandom } from './random.js';
import { createGates, advanceGates } from './gates.js';

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function readBest() {
  try { return Math.max(0, Number.parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0); }
  catch { return 0; }
}

export function flightRating(state) {
  if (state.score >= 30 && state.maxCombo >= 8) return 'ACE';
  if (state.score >= 15) return 'NAVIGATOR';
  if (state.score >= 5) return 'AVIATOR';
  return 'CADET';
}

export function createFlight(seed, best = 0) {
  let random = createRandom(seed);
  const state = { best };
  function reset() {
    random = createRandom(seed);
    Object.assign(state, {
      screen: 'play', x: 0, bank: 0, pitch: 0, heading: 72,
      alt: FLIGHT.startAltitude, speed: FLIGHT.startSpeed, throttle: 0.65,
      score: 0, points: 0, combo: 0, maxCombo: 0, multiplier: 1,
      time: FLIGHT.startTime, elapsed: 0, damage: 0, flash: 0, shake: 0,
      wind: 0, stall: false, stallTime: 0, feedback: '', feedbackTime: 0, endReason: '',
      gates: createGates(random),
    });
    return state;
  }
  function finish(reason) {
    if (state.screen !== 'play') return;
    state.screen = 'over';
    state.endReason = reason;
    state.best = Math.max(state.best, state.score);
  }
  function pause() {
    if (state.screen === 'play') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'play';
  }
  function step(dt, controls) {
    if (state.screen !== 'play') return [];
    const events = [];
    const steer = clamp(controls.steer || 0, -1, 1);
    const trim = clamp(controls.pitch || 0, -1, 1);
    state.elapsed += dt;
    state.time = Math.max(0, FLIGHT.startTime - state.elapsed);
    state.flash = Math.max(0, state.flash - dt);
    state.shake = Math.max(0, state.shake - dt * 25);
    state.feedbackTime = Math.max(0, state.feedbackTime - dt);
    state.throttle = clamp(state.throttle + (controls.throttleDelta || 0) * dt * 0.32, 0, 1);
    // Two long gust waves provide predictable but constantly changing crosswind.
    state.wind = Math.sin(state.elapsed * 0.47) * 0.055 + Math.sin(state.elapsed * 1.31 + 0.7) * 0.025;
    state.bank += (steer * 34 - state.bank) * Math.min(1, dt * 4.5);
    state.pitch += (trim * 1.5 - state.pitch) * Math.min(1, dt * 2.5);
    state.x = clamp(state.x + (steer * 0.64 + state.wind) * dt, -1.1, 1.1);
    state.heading = (state.heading + (steer * 25 + state.wind * 18) * dt + 360) % 360;
    const targetSpeed = 160 + state.throttle * 120 - Math.max(0, trim) * 20;
    state.speed = clamp(state.speed + (targetSpeed - state.speed) * dt * 0.65, FLIGHT.minSpeed, FLIGHT.maxSpeed);
    state.stall = state.speed < 180;
    state.stallTime = state.stall ? state.stallTime + dt : 0;
    state.alt = clamp(state.alt + (trim * 250 - steer * steer * 34 - (state.stall ? 360 : 0)) * dt, FLIGHT.minAltitude, FLIGHT.maxAltitude);
    events.push(...advanceGates(state, dt, random));
    if (state.alt < 1200) { state.damage += dt * 0.16; state.flash = Math.max(state.flash, 0.08); }
    if (state.damage >= 3) finish('airframe');
    else if (state.alt <= FLIGHT.minAltitude) finish('terrain');
    else if (state.time <= 0) finish('sunset');
    if (state.screen === 'over') events.push({ type: 'ended' });
    return events;
  }
  reset();
  state.screen = 'title';
  return { state, reset, step, pause, finish };
}

export function saveBest(best) {
  try { localStorage.setItem(BEST_KEY, String(best)); } catch {}
}

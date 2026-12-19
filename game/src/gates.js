import { FLIGHT, TAU } from './config.js';

export function createGates(random) {
  return Array.from({ length: 5 }, (_, index) => ({
    z: FLIGHT.gateDepth + index * 470, x: (random() - 0.5) * 0.8, phase: random() * TAU,
  }));
}

export function nextGate(state) {
  return state.gates.find((gate) => !gate.done && gate.z > 0) || null;
}

export function gateBearing(state) {
  const gate = nextGate(state);
  return gate ? Math.atan2((gate.x - state.x) * 600, Math.max(1, gate.z)) * 180 / Math.PI : 0;
}

export function advanceGates(state, dt, random) {
  const events = [];
  for (const gate of state.gates) {
    gate.z -= state.speed * dt;
    gate.x += Math.sin(state.elapsed * 0.75 + gate.phase) * dt * 0.025;
    if (gate.z > 0 || gate.done) continue;
    gate.done = true;
    if (Math.abs(gate.x - state.x) < 0.16) {
      state.score++;
      state.combo++;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.multiplier = Math.min(4, 1 + Math.floor(state.combo / 3));
      const award = 100 * state.multiplier;
      state.points += award;
      state.feedback = `GATE CLEAR  +${award}   /   ${state.multiplier}×`;
      events.push({ type: 'gate', combo: state.combo, score: state.score });
    } else {
      state.damage++;
      state.combo = 0;
      state.multiplier = 1;
      state.flash = 0.55;
      state.shake = 11;
      state.feedback = 'GATE MISSED  /  AIRFRAME DAMAGED';
      events.push({ type: 'miss' });
    }
    state.feedbackTime = 1.7;
  }
  state.gates = state.gates.filter((gate) => gate.z > -170);
  while (state.gates.length < 5) {
    const lastDepth = Math.max(...state.gates.map((gate) => gate.z), 0);
    state.gates.push({ z: lastDepth + FLIGHT.gateSpacing + random() * 180, x: (random() - 0.5) * 1.15, phase: random() * TAU });
  }
  return events;
}

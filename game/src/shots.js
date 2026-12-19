import { clamp } from './flight-model.js';
import { nextGate } from './gates.js';

export const SHOT_NAMES = new Set(['start', 'play', 'end']);

// The staging pilot flies the same crosswind, scoring and countdown as the player.
export function stagingPilot(state) {
  const gate = nextGate(state);
  return {
    steer: gate ? clamp((gate.x - state.x) * 5 - state.wind / 0.64, -1, 1) : 0,
    pitch: clamp((3400 - state.alt) / 200, -0.2, 0.2),
    throttleDelta: 0,
  };
}

export function stageShot(name, flight) {
  flight.reset();
  flight.state.best = 0;
  if (name === 'start') { flight.state.screen = 'title'; return; }
  const duration = name === 'play' ? 21 : 91;
  for (let frame = 0; frame < duration * 120 && flight.state.screen === 'play'; frame++) {
    flight.step(1 / 120, stagingPilot(flight.state));
  }
}

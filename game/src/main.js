import { createFlight, readBest, saveBest } from './flight-model.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createFlightAudio } from './audio.js';
import { createRenderer } from './render.js';
import { SHOT_NAMES, stageShot } from './shots.js';

const canvas = document.querySelector('#game');
const status = document.querySelector('#status');
const query = new URLSearchParams(location.search);
const requestedSeed = Number.parseInt(query.get('seed') || '', 10);
const seed = Number.isFinite(requestedSeed) ? requestedSeed : Math.floor(Math.random() * 2147483647);
const shot = query.get('shot');
const staged = SHOT_NAMES.has(shot);
const flight = createFlight(seed, staged ? 0 : readBest());
const input = createInput(canvas);
const audio = createFlightAudio();
const renderer = createRenderer(canvas);
let lastScreen;

function announceScreen() {
  const { state } = flight;
  if (state.screen === lastScreen) return;
  lastScreen = state.screen;
  canvas.dataset.screen = state.screen;
  const descriptions = {
    title: 'Bluewake. Press Enter or click to fly.',
    play: 'Flight active. Steer through glowing gates. P or Escape pauses.',
    paused: 'Flight paused. Press P, Escape or Enter to resume.',
    over: `Flight ended. ${state.score} gates, ${state.points} points, best streak ${state.maxCombo}. Press Enter to fly again.`,
  };
  status.textContent = descriptions[state.screen];
}

document.addEventListener('visibilitychange', () => {
  if (!staged && document.hidden && flight.state.screen === 'play') flight.pause();
});
window.addEventListener('blur', () => {
  if (!staged && flight.state.screen === 'play') flight.pause();
});

if (staged) stageShot(shot, flight);
let last = performance.now(), accumulator = 0;
function frame(now) {
  const delta = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const actions = input.takeActions();
  if (!staged) {
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (flight.state.screen === 'paused') flight.pause();
      else if (flight.state.screen !== 'play') flight.reset();
    }
    if (actions & ACTION_PAUSE) flight.pause();
    if (flight.state.screen === 'play') {
      accumulator += delta;
      const controls = input.axes(renderer.view.width, renderer.view.height);
      while (accumulator >= 1 / 120) {
        for (const event of flight.step(1 / 120, controls)) {
          audio.play(event);
          if (event.type === 'ended') saveBest(flight.state.best);
          else if (event.type === 'gate') status.textContent = `Gate ${event.score} cleared. Streak ${event.combo}.`;
          else if (event.type === 'miss') status.textContent = 'Gate missed. Airframe damaged.';
        }
        accumulator -= 1 / 120;
      }
    } else accumulator = 0;
  }
  renderer.draw(flight.state);
  announceScreen();
  if (staged) document.documentElement.dataset.shotReady = shot;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

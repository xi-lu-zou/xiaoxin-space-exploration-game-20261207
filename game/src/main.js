// Starlight Surveyor: the loop that ties it together. Fixed-step simulation,
// screens for title / play / complete / over, click-to-fly autopilot, and
// the ?shot= scenes the screenshots are taken from.
import { STEP, VIEW, WORLD } from './config.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { addLog, createWorld, nearestBody, step } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '20261204') || 20261204;
const shot = params.get('shot');
const input = createInput(canvas);

let staged = null;
let state = createWorld(seed);
let screen = 'title';
if (shot) {
  staged = stageShot(shot, seed);
  state = staged.state;
  screen = staged.screen;
}

function cameraFor(s) {
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, s.ship.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, s.ship.y - VIEW.height / 2)),
  };
}

function launch() {
  state.status = 'play';
  screen = 'play';
  addLog(state, 'Launched from the Aurora — survey all six targets, then come home.');
}

function restart() {
  state = createWorld(seed);
  state.status = 'title';
  screen = 'title';
}

function statusText() {
  if (screen === 'title') return 'Starlight Surveyor. Press Enter to launch.';
  if (screen === 'complete') return `Mission complete. Final score ${state.score}.`;
  if (screen === 'over') return 'Ship lost. Press R to try again.';
  const surveyed = state.bodies.filter((b) => b.kind !== 'home' && b.surveyed).length;
  return `Fuel ${Math.round(state.ship.fuel)}, hull ${Math.round(state.ship.hull)}, minerals ${state.resources.minerals}, surveyed ${surveyed} of 6.`;
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  input.read();
  if (input.restart) {
    input.restart = false;
    restart();
  } else if (!staged) {
    if (screen === 'title' && (input.enter || input.click)) {
      input.enter = false;
      input.click = null;
      launch();
    } else if (screen === 'play' && !input.pause) {
      if (input.click) {
        const cam = cameraFor(state);
        const wx = input.click.x + cam.x;
        const wy = input.click.y + cam.y;
        const body = nearestBody(state, wx, wy, 60);
        state.autopilot = body;
        input.click = null;
      }
      const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const thrust = input.up ? 1 : 0;
      acc += dt;
      while (acc >= STEP) {
        step(state, { turn, thrust }, STEP);
        acc -= STEP;
        if (state.status === 'complete') screen = 'complete';
        else if (state.status === 'over') screen = 'over';
      }
    } else {
      input.click = null;
    }
  }
  input.enter = false;
  draw(ctx, state, screen);
  if (input.pause && screen === 'play') {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#dfe9ff';
    ctx.font = 'bold 40px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', VIEW.width / 2, VIEW.height / 2);
  }
  statusLine.textContent = statusText();
  requestAnimationFrame(frame);
}

canvas.width = VIEW.width;
canvas.height = VIEW.height;
// Test hook for the headless playtest: read-only view of the live state.
window.__surveyor = { get state() { return state; }, get screen() { return screen; } };
requestAnimationFrame(frame);

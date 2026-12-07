// Screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by the same autopilot the player
// gets from clicking a planet, so every frame is what a real flight looks
// like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createWorld, step, surveyedCount } from './world.js';

const SAMPLE = STEP;

// Fly the autopilot at `body` until it is surveyed (or the clock runs out).
function flyAndSurvey(state, body, maxSeconds) {
  state.autopilot = body;
  const limit = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    step(state, { turn: 0, thrust: 0 }, SAMPLE);
    if (body.surveyed || state.status !== 'play') return;
    if (!state.autopilot) state.autopilot = body;
  }
}

// Fly toward `body` until the ship is within `within` pixels of it.
function flyToward(state, body, within, maxSeconds) {
  state.autopilot = body;
  const limit = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    step(state, { turn: 0, thrust: 0 }, SAMPLE);
    if (state.status !== 'play') return;
    const dx = state.ship.x - body.x;
    const dy = state.ship.y - body.y;
    if (Math.hypot(dx, dy) < within) return;
    if (!state.autopilot) state.autopilot = body;
  }
}

/** Set a fresh world to the named scene and return it with its screen. */
export function stageShot(name, seed) {
  const state = createWorld(seed);
  state.status = 'play';
  if (name === 'end') {
    for (const id of SURVEY_ROUTE) {
      const body = state.bodies.find((b) => b.id === id);
      flyAndSurvey(state, body, 120);
      if (state.status !== 'play') break;
    }
    if (state.status === 'play') {
      const home = state.bodies.find((b) => b.id === 'aurora');
      state.autopilot = home;
      const limit = Math.floor(120 / SAMPLE);
      for (let i = 0; i < limit; i += 1) {
        step(state, { turn: 0, thrust: 0 }, SAMPLE);
        if (state.status !== 'play') break;
        if (!state.autopilot) state.autopilot = home;
      }
    }
    return { state, screen: state.status === 'complete' ? 'complete' : 'play' };
  }
  if (name === 'play') {
    const ember = state.bodies.find((b) => b.id === 'ember');
    const verdant = state.bodies.find((b) => b.id === 'verdant');
    const azure = state.bodies.find((b) => b.id === 'azure');
    flyAndSurvey(state, ember, 120);
    flyAndSurvey(state, verdant, 120);
    flyToward(state, azure, 420, 60);
    return { state, screen: 'play' };
  }
  // start: a few seconds of drift beside the Aurora, title over it.
  for (let i = 0; i < Math.floor(4 / SAMPLE); i += 1) step(state, { turn: 0, thrust: 0 }, SAMPLE);
  state.status = 'title';
  return { state, screen: 'title' };
}

/** The six targets in survey order, for the autopilot's route. */
export const SURVEY_ROUTE = ['ember', 'azure', 'verdant', 'rust', 'frost', 'haven'];

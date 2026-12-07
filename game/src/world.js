// Starlight Surveyor: the world and its rules. One state object, one fixed
// step, no wall clock inside: the same inputs always give the same flight.
import { ASTEROIDS, BODIES, COLORS, DISCOVERIES, DOCK, MISSION, SHIP, WORLD, YIELDS } from './config.js';
import { clamp, distance, int, mulberry32, range } from './random.js';

export const EVENT_COMPLETE = 1;
export const EVENT_OVER = 2;
export const EVENT_SURVEYED = 4;

/** A fresh world for `seed`: the ship at the Aurora, six targets waiting. */
export function createWorld(seed) {
  const rand = mulberry32(seed);
  const bodies = BODIES.map((b) => ({ ...b, surveyed: false, harvest: 0 }));
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    const inBelt = i < 18;
    const x = inBelt ? range(rand, 1000, 1800) : range(rand, 150, WORLD.width - 150);
    const y = inBelt ? range(rand, 850, 1350) : range(rand, 150, WORLD.height - 150);
    const verts = [];
    const points = int(rand, 7, 10);
    for (let p = 0; p < points; p += 1) verts.push(range(rand, 0.7, 1.15));
    asteroids.push({
      x, y,
      vx: range(rand, -ASTEROIDS.maxSpeed, ASTEROIDS.maxSpeed),
      vy: range(rand, -ASTEROIDS.maxSpeed, ASTEROIDS.maxSpeed),
      radius: range(rand, ASTEROIDS.minRadius, ASTEROIDS.maxRadius),
      verts, rot: range(rand, 0, Math.PI * 2), rotSpeed: range(rand, -0.4, 0.4),
    });
  }
  return {
    seed,
    time: 0,
    status: 'title',
    score: 0,
    ship: {
      x: 300, y: 780, vx: 0, vy: 0, angle: -Math.PI / 2,
      hull: SHIP.hull, fuel: SHIP.fuel, invulnerable: 0, thrusting: false,
    },
    resources: { minerals: 0 },
    bodies,
    asteroids,
    log: [],
    docked: null,
    autopilot: null,
    warnedFuel: false,
  };
}

/** Append a timestamped line to the discovery log. */
export function addLog(state, text) {
  state.log.push({ t: state.time, text });
  if (state.log.length > 40) state.log.shift();
}

/** How many of the six targets are surveyed. */
export function surveyedCount(state) {
  return state.bodies.filter((b) => b.kind !== 'home' && b.surveyed).length;
}

/** The body nearest to a point, when it is within `within` pixels. */
export function nearestBody(state, x, y, within) {
  let best = null;
  let bestDist = within;
  for (const body of state.bodies) {
    const d = distance({ x, y }, body) - body.radius;
    if (d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  return best;
}

/** Final score: survey pay, banked minerals, fuel left, and a time bonus. */
export function finalScore(state) {
  const survey = surveyedCount(state) * 100;
  const timeBonus = Math.max(0, MISSION.timeBonus - Math.floor(state.time));
  return survey + state.resources.minerals + Math.round(state.ship.fuel) + timeBonus;
}

// Steer the ship toward a point and come to rest just off it: an arrive
// behaviour — the wanted speed shrinks as the gap closes, and the thrust
// points along (wanted velocity minus current velocity), so the ship brakes
// instead of orbiting. Shared by the click autopilot and the screenshot
// autopilot, so both fly the same way.
export function autopilotInput(state, target) {
  const ship = state.ship;
  const stopDist = target.radius + 18;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const wantSpeed = clamp((dist - stopDist) * 0.9, 0, SHIP.maxSpeed);
  const wantVx = dist > 0 ? (dx / dist) * wantSpeed : 0;
  const wantVy = dist > 0 ? (dy / dist) * wantSpeed : 0;
  const steerX = wantVx - ship.vx;
  const steerY = wantVy - ship.vy;
  const steerMag = Math.hypot(steerX, steerY);
  if (steerMag < 8) return { turn: 0, thrust: 0 };
  const want = Math.atan2(steerY, steerX);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = clamp(diff * 2.2, -1, 1);
  const thrust = Math.abs(diff) < 0.9 ? clamp(steerMag / 120, 0.2, 1) : 0;
  return { turn, thrust };
}

/** Advance the world one fixed step. `input` is { turn, thrust, autopilot }. */
export function step(state, input, dt) {
  if (state.status !== 'play') return 0;
  const ship = state.ship;
  state.time += dt;
  if (ship.invulnerable > 0) ship.invulnerable -= dt;

  // Steering: either the pilot's hands or the autopilot's.
  let turn = input.turn || 0;
  let thrust = input.thrust || 0;
  if (state.autopilot) {
    const drive = autopilotInput(state, state.autopilot);
    turn = drive.turn;
    thrust = drive.thrust;
    const d = distance(ship, state.autopilot);
    if (d < state.autopilot.radius + DOCK.range + 10) state.autopilot = null;
  }
  ship.angle += turn * SHIP.turnRate * dt;
  const hasFuel = ship.fuel > 0;
  ship.thrusting = thrust > 0 && hasFuel;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * thrust * dt);
    if (ship.fuel === 0 && !state.warnedFuel) {
      state.warnedFuel = true;
      addLog(state, 'Fuel empty — drift to a fuel world or Haven Station.');
    }
  }
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, 40, WORLD.width - 40);
  ship.y = clamp(ship.y + ship.vy * dt, 40, WORLD.height - 40);
  if (ship.x <= 40 || ship.x >= WORLD.width - 40) ship.vx *= -0.4;
  if (ship.y <= 40 || ship.y >= WORLD.height - 40) ship.vy *= -0.4;

  // Asteroids drift, wrap, and hurt when they catch the ship.
  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.rotSpeed * dt;
    if (rock.x < -40) rock.x = WORLD.width + 40;
    if (rock.x > WORLD.width + 40) rock.x = -40;
    if (rock.y < -40) rock.y = WORLD.height + 40;
    if (rock.y > WORLD.height + 40) rock.y = -40;
    if (ship.invulnerable <= 0 && distance(ship, rock) < rock.radius + SHIP.radius) {
      ship.hull -= ASTEROIDS.damage;
      ship.invulnerable = 1.2;
      const away = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx += Math.cos(away) * 200;
      ship.vy += Math.sin(away) * 200;
      addLog(state, `Hull hit by an asteroid — integrity ${Math.max(0, Math.round(ship.hull))}%.`);
      if (ship.hull <= 0) {
        ship.hull = 0;
        state.status = 'over';
        return EVENT_OVER;
      }
    }
  }

  // Docking: slow and close to a body starts a survey; finishing one banks
  // its yield and writes the discovery into the log.
  let docked = null;
  for (const body of state.bodies) {
    if (distance(ship, body) < body.radius + DOCK.range && speed < DOCK.maxSpeed) {
      docked = body;
      break;
    }
  }
  state.docked = docked;
  if (docked) {
    if (docked.kind === 'home') {
      if (surveyedCount(state) >= MISSION.targets) {
        state.score = finalScore(state);
        state.status = 'complete';
        addLog(state, 'Survey complete — welcome home, Surveyor.');
        return EVENT_COMPLETE;
      }
      docked.harvest = 0;
    } else if (!docked.surveyed) {
      docked.harvest += dt / DOCK.harvestSeconds;
      if (docked.harvest >= 1) {
        docked.surveyed = true;
        docked.harvest = 0;
        const y = YIELDS[docked.kind];
        ship.fuel = clamp(ship.fuel + y.fuel, 0, SHIP.fuel);
        state.resources.minerals += y.minerals;
        if (docked.kind === 'station') ship.hull = SHIP.hull;
        state.warnedFuel = false;
        addLog(state, `Surveyed ${docked.name} — ${DISCOVERIES[docked.id]} ${y.note}.`);
        return EVENT_SURVEYED;
      }
    } else {
      // Revisiting a surveyed body still tops up what it offers.
      const y = YIELDS[docked.kind];
      if (y.fuel > 0 && ship.fuel < SHIP.fuel) ship.fuel = clamp(ship.fuel + 30 * dt, 0, SHIP.fuel);
      if (docked.kind === 'station' && ship.hull < SHIP.hull) ship.hull = clamp(ship.hull + 20 * dt, 0, SHIP.hull);
      docked.harvest = 1;
    }
  } else {
    for (const body of state.bodies) if (!body.surveyed) body.harvest = Math.max(0, body.harvest - dt / DOCK.harvestSeconds);
  }
  return 0;
}

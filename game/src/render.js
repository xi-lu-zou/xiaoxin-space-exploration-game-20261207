// Starlight Surveyor: everything the eye sees. One canvas, no images: the
// sky, the planets, the ship and the HUD are all drawn from the same state
// the simulation steps, so a screenshot is always a true frame of play.
import { COLORS, MISSION, SHIP, VIEW, WORLD } from './config.js';
import { surveyedCount } from './world.js';
import { mulberry32, range } from './random.js';

// A fixed sky: three parallax star layers and five soft nebulae, all placed
// by seed so the map looks the same every run.
const skyRand = mulberry32(20261204);
const STARS = [];
for (let layer = 0; layer < 3; layer += 1) {
  for (let i = 0; i < 130; i += 1) {
    STARS.push({
      x: skyRand() * WORLD.width, y: skyRand() * WORLD.height,
      r: range(skyRand, 0.6, 1.6 + layer * 0.5),
      a: range(skyRand, 0.35, 0.9),
      layer,
    });
  }
}
const NEBULAE = [];
const NEBULA_COLORS = ['88, 90, 180', '40, 120, 140', '140, 60, 120', '60, 100, 60', '150, 100, 50'];
for (let i = 0; i < 5; i += 1) {
  NEBULAE.push({
    x: range(skyRand, 300, WORLD.width - 300),
    y: range(skyRand, 300, WORLD.height - 300),
    r: range(skyRand, 320, 560),
    color: NEBULA_COLORS[i],
  });
}

function camera(state) {
  const ship = state.ship;
  const x = Math.max(0, Math.min(WORLD.width - VIEW.width, ship.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(WORLD.height - VIEW.height, ship.y - VIEW.height / 2));
  return { x, y };
}

function drawSky(ctx, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#04060f');
  grad.addColorStop(1, '#0a1024');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const neb of NEBULAE) {
    const nx = neb.x - cam.x;
    const ny = neb.y - cam.y;
    if (nx < -neb.r || nx > VIEW.width + neb.r || ny < -neb.r || ny > VIEW.height + neb.r) continue;
    const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.r);
    g.addColorStop(0, `rgba(${neb.color}, 0.16)`);
    g.addColorStop(1, `rgba(${neb.color}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(nx - neb.r, ny - neb.r, neb.r * 2, neb.r * 2);
  }
  for (const star of STARS) {
    const px = star.x - cam.x * (0.25 + star.layer * 0.25);
    const py = star.y - cam.y * (0.25 + star.layer * 0.25);
    const sx = ((px % WORLD.width) + WORLD.width) % WORLD.width;
    const sy = ((py % WORLD.height) + WORLD.height) % WORLD.height;
    if (sx < 0 || sx > VIEW.width || sy < 0 || sy > VIEW.height) continue;
    const twinkle = 0.75 + 0.25 * Math.sin(time * 2 + star.x);
    ctx.globalAlpha = star.a * twinkle;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBody(ctx, cam, body, time) {
  const x = body.x - cam.x;
  const y = body.y - cam.y;
  if (x < -body.radius - 90 || x > VIEW.width + 90 || y < -body.radius - 90 || y > VIEW.height + 90) return;
  if (body.kind === 'station') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.25);
    ctx.strokeStyle = body.color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-body.radius, 0);
    ctx.lineTo(body.radius, 0);
    ctx.moveTo(0, -body.radius);
    ctx.lineTo(0, body.radius);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = body.color;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.kind === 'home') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#e8d27a';
    ctx.beginPath();
    ctx.moveTo(-52, 0);
    ctx.lineTo(-20, -16);
    ctx.lineTo(46, -8);
    ctx.lineTo(58, 0);
    ctx.lineTo(46, 8);
    ctx.lineTo(-20, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8fa3c8';
    ctx.fillRect(-34, -6, 60, 12);
    ctx.restore();
  } else {
    const g = ctx.createRadialGradient(x - body.radius * 0.35, y - body.radius * 0.4, body.radius * 0.1, x, y, body.radius);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, body.color);
    g.addColorStop(1, '#0a0f1e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, body.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#000000';
    const craters = 5;
    for (let i = 0; i < craters; i += 1) {
      const a = (i / craters) * Math.PI * 2 + body.x;
      const cx = x + Math.cos(a) * body.radius * 0.45;
      const cy = y + Math.sin(a) * body.radius * 0.4;
      ctx.beginPath();
      ctx.arc(cx, cy, body.radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (body.ring) {
      ctx.strokeStyle = 'rgba(220, 235, 255, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, body.radius * 1.5, body.radius * 0.35, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Surveyed bodies wear a gold ring; the docked one shows harvest progress.
  if (body.surveyed && body.kind !== 'home') {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, body.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = body.surveyed ? COLORS.gold : COLORS.ink;
  ctx.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(body.name, x, y + body.radius + 22);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(body.surveyed ? 'surveyed ✓' : body.sub, x, y + body.radius + 40);
}

function drawAsteroids(ctx, cam, state) {
  ctx.fillStyle = '#7d8598';
  for (const rock of state.asteroids) {
    const x = rock.x - cam.x;
    const y = rock.y - cam.y;
    if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    for (let i = 0; i < rock.verts.length; i += 1) {
      const a = (i / rock.verts.length) * Math.PI * 2;
      const r = rock.radius * rock.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, cam, state, time) {
  const ship = state.ship;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = ship.invulnerable > 0 && Math.floor(time * 10) % 2 === 0 ? 0.45 : 1;
  ctx.fillStyle = '#eef4ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#57d7ff';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  if (state.autopilot) {
    const tx = state.autopilot.x - cam.x;
    const ty = state.autopilot.y - cam.y;
    ctx.strokeStyle = `rgba(87, 215, 255, ${0.5 + 0.3 * Math.sin(time * 4)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(tx, ty, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// A labelled bar: name, fill fraction, colour.
function drawBar(ctx, x, y, w, label, frac, color) {
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, w * Math.max(0, Math.min(1, frac))), 10);
}

function drawHud(ctx, state) {
  const ship = state.ship;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.strokeStyle = COLORS.line;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(VIEW.width, 64);
  ctx.stroke();
  drawBar(ctx, 16, 34, 150, 'FUEL', ship.fuel / SHIP.fuel, ship.fuel < 25 ? COLORS.bad : '#57d7ff');
  drawBar(ctx, 182, 34, 150, 'HULL', ship.hull / SHIP.hull, ship.hull < 30 ? COLORS.bad : COLORS.good);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`MINERALS ${state.resources.minerals}`, 352, 28);
  ctx.fillText(`SAMPLES ${surveyedCount(state)}/${MISSION.targets}`, 352, 50);
  ctx.textAlign = 'right';
  const mins = Math.floor(state.time / 60);
  const secs = Math.floor(state.time % 60).toString().padStart(2, '0');
  ctx.fillText(`T+${mins}:${secs}`, VIEW.width - 16, 28);
  ctx.fillStyle = surveyedCount(state) >= MISSION.targets ? COLORS.gold : COLORS.dim;
  ctx.fillText(surveyedCount(state) >= MISSION.targets ? 'RETURN TO AURORA ▸' : 'SURVEY ALL 6 TARGETS', VIEW.width - 16, 50);
  if (state.docked && state.docked.kind !== 'home') {
    const body = state.docked;
    const label = body.surveyed ? 'REFUELLING…' : `SURVEYING ${body.name.toUpperCase()}…`;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, VIEW.width / 2, 92);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(VIEW.width / 2 - 90, 100, 180, 8);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(VIEW.width / 2 - 90, 100, 180 * Math.min(1, body.harvest), 8);
  }
}

function drawMinimap(ctx, state, cam) {
  const mw = 210;
  const mh = 146;
  const mx = 16;
  const my = VIEW.height - mh - 16;
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = COLORS.line;
  ctx.strokeRect(mx, my, mw, mh);
  for (const body of state.bodies) {
    ctx.fillStyle = body.surveyed ? COLORS.gold : body.color;
    ctx.beginPath();
    ctx.arc(mx + body.x * sx, my + body.y * sy, body.kind === 'home' ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + state.ship.x * sx, my + state.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.strokeRect(mx + cam.x * sx, my + cam.y * sy, VIEW.width * sx, VIEW.height * sy);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('AUR-7 SYSTEM', mx, my - 6);
}

function drawLog(ctx, state) {
  const w = 330;
  const x = VIEW.width - w - 16;
  const entries = state.log.slice(-6);
  const h = 34 + entries.length * 20;
  const y = VIEW.height - h - 16;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.line;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 12, y + 20);
  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  entries.forEach((entry, i) => {
    const mins = Math.floor(entry.t / 60);
    const secs = Math.floor(entry.t % 60).toString().padStart(2, '0');
    ctx.fillStyle = i === entries.length - 1 ? COLORS.ink : COLORS.dim;
    ctx.fillText(`${mins}:${secs}  ${entry.text}`, x + 12, y + 42 + i * 20, w - 24);
  });
}

function drawCenter(ctx, lines, accent) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  let y = 210;
  for (const line of lines) {
    ctx.fillStyle = line.color || COLORS.ink;
    ctx.font = line.font;
    ctx.fillText(line.text, VIEW.width / 2, y);
    y += line.gap;
  }
  if (accent) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(accent, VIEW.width / 2, y + 10);
  }
}

/** Draw one frame: the world, the HUD, and whichever screen is up. */
export function draw(ctx, state, screen) {
  const time = state.time;
  const cam = camera(state);
  drawSky(ctx, cam, time);
  for (const body of state.bodies) drawBody(ctx, cam, body, time);
  drawAsteroids(ctx, cam, state);
  drawShip(ctx, cam, state, time);
  if (screen === 'play') {
    drawHud(ctx, state);
    drawMinimap(ctx, state, cam);
    drawLog(ctx, state);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows to fly · click a planet to autopilot · R to restart', VIEW.width / 2, VIEW.height - 14);
  } else if (screen === 'title') {
    drawCenter(ctx, [
      { text: 'STARLIGHT SURVEYOR', font: 'bold 56px ui-monospace, Menlo, Consolas, monospace', color: COLORS.gold, gap: 70 },
      { text: 'Six worlds. One ship. A logbook to fill.', font: '20px ui-monospace, Menlo, Consolas, monospace', gap: 44 },
      { text: 'Survey every world, then bring the samples home to the Aurora.', font: '16px ui-monospace, Menlo, Consolas, monospace', color: COLORS.dim, gap: 40 },
      { text: 'WASD / arrows — thrust    ·    click a planet — autopilot', font: '16px ui-monospace, Menlo, Consolas, monospace', gap: 40 },
      { text: 'Dock slow to survey · mind the asteroids · watch your fuel', font: '16px ui-monospace, Menlo, Consolas, monospace', color: COLORS.dim, gap: 40 },
    ], 'Press Enter or click to launch');
  } else if (screen === 'complete') {
    drawHud(ctx, state);
    drawCenter(ctx, [
      { text: 'MISSION COMPLETE', font: 'bold 48px ui-monospace, Menlo, Consolas, monospace', color: COLORS.gold, gap: 64 },
      { text: `Surveyed ${surveyedCount(state)}/${MISSION.targets} worlds · ${state.resources.minerals} minerals banked`, font: '20px ui-monospace, Menlo, Consolas, monospace', gap: 44 },
      { text: `FINAL SCORE  ${state.score}`, font: 'bold 28px ui-monospace, Menlo, Consolas, monospace', color: COLORS.ink, gap: 40 },
    ], 'Press R to fly again');
  } else if (screen === 'over') {
    drawHud(ctx, state);
    drawCenter(ctx, [
      { text: 'SHIP LOST', font: 'bold 48px ui-monospace, Menlo, Consolas, monospace', color: COLORS.bad, gap: 64 },
      { text: 'The Aurora will send another surveyor. The stars keep waiting.', font: '20px ui-monospace, Menlo, Consolas, monospace', color: COLORS.dim, gap: 44 },
    ], 'Press R to try again');
  }
}

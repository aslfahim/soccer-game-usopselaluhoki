// render.js — everything the eye sees, painted on one canvas:
// the alley pitch, the goals, the kids in sarong kits, the ball,
// the crowd, the chickens, the laundry lines, the scoreboard and
// the clock. Original art, drawn in code — no image files.

import { CANVAS_W, CANVAS_H, PITCH, BALL_R, PLAYER_R, TEAMS, STAMINA } from './config.js';
import { PHASE, formatClock } from './world.js';

const MID_Y = (PITCH.top + PITCH.bottom) / 2;
const MID_X = (PITCH.left + PITCH.right) / 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ------------------------------------------------------------------ pitch

function drawAlley(ctx, state) {
  // Dusk sky over the kampung rooftops.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.top);
  sky.addColorStop(0, '#2b3a67');
  sky.addColorStop(1, '#e08a4c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, PITCH.top);
  // Rooftops and a minaret silhouette.
  ctx.fillStyle = '#241f33';
  const roofs = [[40, 58, 150, 46], [220, 40, 130, 64], [900, 48, 170, 56], [1090, 36, 140, 68]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + w / 2, y - 26);
    ctx.lineTo(x + w + 8, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(620, 18, 14, 86);
  ctx.beginPath();
  ctx.moveTo(612, 18);
  ctx.lineTo(627, -2);
  ctx.lineTo(642, 18);
  ctx.closePath();
  ctx.fill();
  // Sun setting behind the alley.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(640, 66, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,179,71,0.25)';
  ctx.beginPath();
  ctx.arc(640, 66, 40, 0, Math.PI * 2);
  ctx.fill();
}

function drawPitch(ctx) {
  // Packed-dirt street court with mowing stripes.
  ctx.fillStyle = '#c98f4e';
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  const stripeW = (PITCH.right - PITCH.left) / 12;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 12; i += 2) {
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW, PITCH.bottom - PITCH.top);
  }
  // Alley walls: brick along the long sides, the ball bounces off them.
  ctx.fillStyle = '#8a5a3b';
  ctx.fillRect(PITCH.left - 12, PITCH.top - 12, PITCH.right - PITCH.left + 24, 12);
  ctx.fillRect(PITCH.left - 12, PITCH.bottom, PITCH.right - PITCH.left + 24, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = PITCH.left - 12; x < PITCH.right + 12; x += 34) {
    ctx.fillRect(x, PITCH.top - 12, 2, 12);
    ctx.fillRect(x, PITCH.bottom, 2, 12);
  }
  ctx.fillStyle = '#a06a45';
  ctx.fillRect(PITCH.left - 12, PITCH.top - 12, PITCH.right - PITCH.left + 24, 3);
  ctx.fillRect(PITCH.left - 12, PITCH.bottom + 9, PITCH.right - PITCH.left + 24, 3);

  // Chalk lines: boundary, halfway line, centre circle, boxes.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(MID_X, PITCH.top);
  ctx.lineTo(MID_X, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(MID_X, MID_Y, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(MID_X, MID_Y, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and the six-yard chalk.
  for (const side of [1, -1]) {
    const gx = side === 1 ? PITCH.left : PITCH.right;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 120), MID_Y - 120, 120, 240);
    ctx.strokeRect(Math.min(gx, gx + dir * 48), MID_Y - 62, 48, 124);
    ctx.beginPath();
    ctx.arc(gx + dir * 84, MID_Y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner chalk arcs.
  for (const [cx, cy, a0] of [
    [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoal(ctx, side) {
  const gx = side === 'left' ? PITCH.left : PITCH.right;
  const dir = side === 'left' ? -1 : 1;
  // Net: white mesh behind the mouth, posts in front.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(gx + (dir === -1 ? -26 : 0), MID_Y - PITCH.goalHalf, 26, PITCH.goalHalf * 2);
  ctx.strokeStyle = 'rgba(120,120,120,0.6)';
  ctx.lineWidth = 1;
  for (let y = MID_Y - PITCH.goalHalf; y <= MID_Y + PITCH.goalHalf; y += 10) {
    ctx.beginPath();
    ctx.moveTo(gx + (dir === -1 ? -26 : 0), y);
    ctx.lineTo(gx + (dir === -1 ? 0 : 26), y);
    ctx.stroke();
  }
  for (let x = 0; x <= 26; x += 8) {
    ctx.beginPath();
    ctx.moveTo(gx + dir * x, MID_Y - PITCH.goalHalf);
    ctx.lineTo(gx + dir * x, MID_Y + PITCH.goalHalf);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f8f8f8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(gx, MID_Y - PITCH.goalHalf);
  ctx.lineTo(gx, MID_Y + PITCH.goalHalf);
  ctx.stroke();
  ctx.fillStyle = '#f8f8f8';
  ctx.beginPath();
  ctx.arc(gx, MID_Y - PITCH.goalHalf, 5, 0, Math.PI * 2);
  ctx.arc(gx, MID_Y + PITCH.goalHalf, 5, 0, Math.PI * 2);
  ctx.fill();
}

// ------------------------------------------------------------------ people

function drawPlayer(ctx, p, state, isControlled) {
  const team = TEAMS[p.team];
  const bob = p.sprinting ? Math.sin(state.time * 0.6 + p.idx * 2) * 1.5 : Math.sin(state.time * 0.15 + p.idx) * 0.6;
  // Shadow on the dirt.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R * 0.9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bare feet.
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.ellipse(p.x - 6, p.y + PLAYER_R - 1, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(p.x + 6, p.y + PLAYER_R - 1, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Sarong-pattern kit: shirt with a checked sarong band.
  ctx.fillStyle = team.shorts;
  ctx.fillRect(p.x - PLAYER_R + 3, p.y + 2, PLAYER_R * 2 - 6, 12);
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 2 + bob * 0.4, PLAYER_R - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 2 + bob * 0.4, PLAYER_R - 4, 0, Math.PI * 2);
  ctx.stroke();
  // Sarong checks across the shirt.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(p.x + i * 7 - 4, p.y - 14);
    ctx.lineTo(p.x + i * 7 - 4, p.y + 8);
    ctx.stroke();
  }
  // Head, hair, headband.
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.arc(p.x, p.y - PLAYER_R - 8 + bob * 0.4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(p.x, p.y - PLAYER_R - 11 + bob * 0.4, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.trim;
  ctx.fillRect(p.x - 8, p.y - PLAYER_R - 10 + bob * 0.4, 16, 3);
  // Shirt number, big enough to read at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y - 2 + bob * 0.4);
  // The controlled kid gets a ring and a name tag.
  if (isControlled) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('YOU', p.x, p.y - PLAYER_R - 22);
  }
  // Tired legs: a puff when stamina is low.
  if (p.stamina < STAMINA.tiredBelow) {
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('~', p.x + PLAYER_R + 4, p.y - 8);
  }
}

// ------------------------------------------------------------------ ball

function drawBall(ctx, state) {
  const b = state.ball;
  // Motion trail so the ball reads at speed.
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    const f = i / b.trail.length;
    const a = 0.15 + f * 0.45;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - (t.z || 0), BALL_R * (0.55 + 0.6 * f), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow shrinks as the shot rises.
  const h = b.z || 0;
  const shadowScale = Math.max(0.4, 1 - h / 90);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + BALL_R - 1, BALL_R * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball: white with black patches, spinning as it rolls.
  const spin = state.time * 0.12;
  ctx.save();
  ctx.translate(b.x, b.y - h);
  ctx.rotate(spin);
  ctx.fillStyle = '#fbfbfb';
  ctx.beginPath();
  ctx.arc(0, 0, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ crowd

function drawCrowd(ctx, state) {
  const excite = state.crowdExcite;
  const jump = excite > 0.4 ? Math.abs(Math.sin(state.time * 0.5)) * 10 * excite : 0;
  // Villagers on stools along both touchlines, arms up when excited.
  for (let i = 0; i < 9; i++) {
    for (const [y, flip] of [[PITCH.top - 34, 1], [PITCH.bottom + 38, -1]]) {
      const x = 120 + i * 128 + (flip > 0 ? (i % 2) * 20 : (i % 3) * 14);
      const j = (i % 3 === 0) ? jump : 0;
      const shirt = ['#e84a7a', '#3fae6a', '#f2a541', '#7a5fd0', '#e84a7a', '#3fae6a', '#f2a541', '#7a5fd0', '#e84a7a'][i];
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 10, y + 8, 20, 5);
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.arc(x, y - 2 - j, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a2b';
      ctx.beginPath();
      ctx.arc(x, y - 16 - j, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1410';
      ctx.beginPath();
      ctx.arc(x, y - 19 - j, 7, Math.PI, Math.PI * 2);
      ctx.fill();
      if (excite > 0.4) {
        ctx.strokeStyle = shirt;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 9, y - 6 - j);
        ctx.lineTo(x - 15, y - 20 - j);
        ctx.moveTo(x + 9, y - 6 - j);
        ctx.lineTo(x + 15, y - 20 - j);
        ctx.stroke();
      }
    }
  }
  // Chickens pecking along the line, scattering from the ball.
  for (const c of state.chickens) {
    const peck = Math.sin(c.peck) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 6, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f0e6';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c.x + 8, c.y - 5 + peck, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e04040';
    ctx.beginPath();
    ctx.arc(c.x + 8, c.y - 9 + peck, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(c.x + 12, c.y - 5 + peck);
    ctx.lineTo(c.x + 16, c.y - 3 + peck);
    ctx.lineTo(c.x + 12, c.y - 2 + peck);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(c.x - 3, c.y + 6);
    ctx.lineTo(c.x - 3, c.y + 11);
    ctx.moveTo(c.x + 3, c.y + 6);
    ctx.lineTo(c.x + 3, c.y + 11);
    ctx.stroke();
  }
  // Laundry lines strung across the corners: shirts and sarongs drying.
  for (const [x0, x1, y] of [[90, 320, 66], [960, 1190, 66]]) {
    ctx.strokeStyle = '#3a2f28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.quadraticCurveTo((x0 + x1) / 2, y + 12, x1, y);
    ctx.stroke();
    const items = [['#ff6b6b', 0.15], ['#4ecdc4', 0.4], ['#ffe66d', 0.62], ['#a78bfa', 0.85]];
    for (const [color, t] of items) {
      const x = x0 + (x1 - x0) * t;
      const yy = y + 12 * 4 * t * (1 - t) + 4;
      ctx.fillStyle = color;
      ctx.fillRect(x - 11, yy, 22, 20);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(x - 11, yy + 16, 22, 4);
    }
  }
}

// ------------------------------------------------------------------ HUD

function drawScoreboard(ctx, state) {
  const w = 560;
  const x = (CANVAS_W - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(20,16,28,0.88)';
  roundRect(ctx, x, y, w, 58, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 58, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Title and teams.
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('★ KAMPUNG CUP ★', CANVAS_W / 2, y + 12);
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('MERAH', x + 92, y + 38);
  ctx.fillStyle = '#6ea8ff';
  ctx.fillText('BIRU', x + w - 92, y + 38);
  // The score, big in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${state.score.home}  —  ${state.score.away}`, CANVAS_W / 2, y + 38);
  // The clock, right of the board.
  ctx.fillStyle = 'rgba(20,16,28,0.88)';
  roundRect(ctx, x + w + 12, y, 108, 58, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  roundRect(ctx, x + w + 12, y, 108, 58, 12);
  ctx.stroke();
  ctx.fillStyle = state.clock <= 10 && state.phase === PHASE.PLAY ? '#ff5b5b' : '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(formatClock(state.clock), x + w + 66, y + 30);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('CLOCK', x + w + 66, y + 50);
  // Stamina bar for the kid you control, left of the board.
  const human = state.players.find((p) => p.team === 'home' && p.hasBall)
    || state.players.filter((p) => p.team === 'home').sort((a, b) => {
      const da = Math.hypot(a.x - state.ball.x, a.y - state.ball.y);
      const db = Math.hypot(b.x - state.ball.x, b.y - state.ball.y);
      return da - db;
    })[0];
  ctx.fillStyle = 'rgba(20,16,28,0.88)';
  roundRect(ctx, x - 132, y, 120, 58, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  roundRect(ctx, x - 132, y, 120, 58, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('STAMINA', x - 72, y + 13);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x - 122, y + 24, 100, 12);
  ctx.fillStyle = human.stamina < STAMINA.tiredBelow ? '#ff5b5b' : '#4ecdc4';
  ctx.fillRect(x - 122, y + 24, 100 * (human.stamina / STAMINA.max), 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(human.sprinting ? 'SPRINT!' : `No. ${human.number}`, x - 72, y + 48);
}

function drawGoalBanner(ctx, state) {
  const flash = state.goalFlash;
  const scale = 1 + flash * 0.25;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 250);
  ctx.scale(scale, scale);
  ctx.fillStyle = `rgba(255,217,77,${0.25 + flash * 0.5})`;
  ctx.beginPath();
  ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d92626';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText('GOOOL!', 0, 0);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 8;
  ctx.fillText(state.message, CANVAS_W / 2, 330);
  ctx.shadowBlur = 0;
}

function drawConfetti(ctx, state) {
  if (state.phase !== PHASE.GOAL && state.phase !== PHASE.FULLTIME) return;
  const colors = ['#ffd94d', '#ff6b6b', '#4ecdc4', '#a78bfa', '#ffffff'];
  for (let i = 0; i < 90; i++) {
    const seed = i * 137.5;
    const t = ((state.phaseT * 2 + seed) % 720) / 720;
    const x = (seed * 7.3) % CANVAS_W;
    const y = t * CANVAS_H * 0.9;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, 7, 4);
  }
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(12,10,20,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 16;
  ctx.fillText('FULL TIME', CANVAS_W / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(state.message, CANVAS_W / 2, 300);
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(`MERAH ${state.score.home} — ${state.score.away} BIRU`, CANVAS_W / 2, 380);
  ctx.fillStyle = '#c9c9c9';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Passes ${state.stats.passes}   •   Shots ${state.stats.shots}   •   Tackles ${state.stats.tackles}`, CANVAS_W / 2, 440);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R or click to play again', CANVAS_W / 2, 500);
}

function drawHints(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / Arrows — run    •    SHIFT — sprint    •    SPACE — pass    •    Z or CLICK — shoot    •    R — restart', CANVAS_W / 2, CANVAS_H - 18);
  if (state.phase === PHASE.KICKOFF) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('KICK OFF!', CANVAS_W / 2, 92);
  }
}

// ------------------------------------------------------------------ frame

export function renderFrame(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawAlley(ctx, state);
  drawPitch(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
  drawCrowd(ctx, state);
  // Players, sorted so lower kids paint over higher ones.
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  const human = state.players.filter((p) => p.team === 'home').sort((a, b) => {
    const da = Math.hypot(a.x - state.ball.x, a.y - state.ball.y);
    const db = Math.hypot(b.x - state.ball.x, b.y - state.ball.y);
    return da - db;
  })[0];
  for (const p of sorted) drawPlayer(ctx, p, state, p === human);
  drawBall(ctx, state);
  drawScoreboard(ctx, state);
  drawConfetti(ctx, state);
  if (state.phase === PHASE.GOAL) drawGoalBanner(ctx, state);
  drawHints(ctx, state);
  if (state.phase === PHASE.FULLTIME) drawFullTime(ctx, state);
}

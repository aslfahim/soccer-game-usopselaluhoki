// world.js — the match itself: state, physics, AI, passing, shooting,
// stamina, goals and the clock. No drawing here; render.js paints it.

import {
  CANVAS_W, CANVAS_H, PITCH, MATCH_SECONDS, BALL_R, PLAYER_R, PHYSICS, STAMINA, TEAMS, SQUAD_NUMBERS,
} from './config.js';

export const PHASE = {
  KICKOFF: 'kickoff',
  PLAY: 'play',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makePlayer(team, idx, x, y) {
  return {
    team,
    idx,
    number: SQUAD_NUMBERS[idx],
    x, y,
    vx: 0, vy: 0,
    faceX: team === 'home' ? 1 : -1,
    faceY: 0,
    stamina: STAMINA.max,
    sprinting: false,
    hasBall: false,
    homeX: x, homeY: y, // formation anchor the AI drifts back to
    kickCooldown: 0,
  };
}

// Formation spots for a 3v3 alley side: one back, one middle, one up top.
function formationSpots(team) {
  const { left, right, top, bottom } = PITCH;
  const midY = (top + bottom) / 2;
  const span = bottom - top;
  if (team === 'home') {
    return [
      { x: left + 130, y: midY },
      { x: left + 330, y: top + span * 0.28 },
      { x: left + 330, y: top + span * 0.72 },
    ];
  }
  return [
    { x: right - 130, y: midY },
    { x: right - 330, y: top + span * 0.28 },
    { x: right - 330, y: top + span * 0.72 },
  ];
}

export function createMatch() {
  const homeSpots = formationSpots('home');
  const awaySpots = formationSpots('away');
  const state = {
    phase: PHASE.KICKOFF,
    phaseT: 0,
    clock: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    players: [
      ...homeSpots.map((s, i) => makePlayer('home', i, s.x, s.y)),
      ...awaySpots.map((s, i) => makePlayer('away', i, s.x, s.y)),
    ],
    ball: {
      x: (PITCH.left + PITCH.right) / 2,
      y: (PITCH.top + PITCH.bottom) / 2,
      vx: 0, vy: 0,
      z: 0, vz: 0, // z is the shot's rise off the ground
      owner: null, // the player dribbling it, or null when loose
      trail: [],
    },
    lastTouch: 'home',
    goalScorer: null,
    goalFlash: 0,
    message: '',
    messageT: 0,
    stats: { passes: 0, shots: 0, tackles: 0 },
    crowdExcite: 0,
    chickens: [],
    time: 0,
  };
  // Chickens wander the touchline grass; they scatter when the ball nears.
  for (let i = 0; i < 6; i++) {
    state.chickens.push({
      x: 140 + i * 170 + Math.random() * 60,
      y: i % 2 === 0 ? PITCH.top - 26 : PITCH.bottom + 30,
      vx: 0, vy: 0,
      peck: Math.random() * 10,
      flee: 0,
    });
  }
  return state;
}

export function kickoffPositions(state, scoringTeam) {
  const homeSpots = formationSpots('home');
  const awaySpots = formationSpots('away');
  state.players.forEach((p) => {
    const spot = p.team === 'home' ? homeSpots[p.idx] : awaySpots[p.idx];
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0;
    p.stamina = Math.min(STAMINA.max, p.stamina + 20);
    p.hasBall = false; p.kickCooldown = 0;
  });
  state.ball.x = (PITCH.left + PITCH.right) / 2;
  state.ball.y = (PITCH.top + PITCH.bottom) / 2;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.ball.trail.length = 0;
  // The team that conceded kicks off.
  const kicker = state.players.find((p) => p.team === scoringTeam);
  state.ball.owner = kicker;
  kicker.hasBall = true;
  kicker.x = state.ball.x;
  kicker.y = state.ball.y;
  state.phase = PHASE.KICKOFF;
  state.phaseT = 0;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Who the human controls: the home player nearest the ball.
export function controlledPlayer(state) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== 'home') continue;
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function nearestOpponent(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== 'away') continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// A pass picks the teammate most in the direction the carrier faces,
// favouring a forward ball that splits the press.
export function passTo(state, passer) {
  const mates = state.players.filter((p) => p.team === passer.team && p !== passer);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const d = Math.hypot(dx, dy) || 1;
    const facing = (dx * passer.faceX + dy * passer.faceY) / d;
    const forward = passer.team === 'home' ? dx / d : -dx / d;
    const press = nearestOpponent(state, m.x, m.y);
    const space = dist(m.x, m.y, press.x, press.y);
    const score = facing * 1.6 + forward * 1.2 + Math.min(space, 160) / 160 - d / 900;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (!best) return null;
  return best;
}

export function shootAtGoal(state, shooter) {
  const goalX = shooter.team === 'home' ? PITCH.right : PITCH.left;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  // Aim at a corner of the mouth, away from the nearest defender.
  const keeper = nearestOpponent(state, goalX, midY);
  const aimY = keeper.y > midY ? midY - PITCH.goalHalf * 0.6 : midY + PITCH.goalHalf * 0.6;
  return { x: goalX, y: aimY };
}

function kickBall(state, player, tx, ty, power, rise) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy) || 1;
  state.ball.owner = null;
  player.hasBall = false;
  player.kickCooldown = 18;
  state.ball.x = player.x + (dx / d) * (PLAYER_R + BALL_R + 2);
  state.ball.y = player.y + (dy / d) * (PLAYER_R + BALL_R + 2);
  state.ball.vx = (dx / d) * power;
  state.ball.vy = (dy / d) * power;
  state.ball.vz = rise;
  state.ball.z = 0;
  state.lastTouch = player.team;
}

export function tryPass(state, passer) {
  if (!passer.hasBall || passer.kickCooldown > 0) return false;
  const target = passTo(state, passer);
  if (!target) return false;
  const leadX = target.x + target.vx * 8;
  const leadY = target.y + target.vy * 8;
  kickBall(state, passer, leadX, leadY, PHYSICS.passPower, 0);
  state.stats.passes++;
  return true;
}

export function tryShoot(state, shooter, tx = null, ty = null) {
  if (!shooter.hasBall || shooter.kickCooldown > 0) return false;
  const aim = tx === null ? shootAtGoal(state, shooter) : { x: tx, y: ty };
  const d = dist(shooter.x, shooter.y, aim.x, aim.y);
  const power = PHYSICS.shootPower * clamp(d / 420, 0.75, 1.15);
  kickBall(state, shooter, aim.x, aim.y, power, 3.2);
  state.stats.shots++;
  return true;
}

// A loose ball is won by the first player who reaches it; a tackle
// pokes it free from a carrier who dawdles in the press.
export function contestBall(state) {
  const b = state.ball;
  if (b.owner) {
    const carrier = b.owner;
    for (const p of state.players) {
      if (p.team === carrier.team) continue;
      if (dist(p.x, p.y, b.x, b.y) < PLAYER_R + BALL_R - 2 && p.kickCooldown <= 0) {
        // Tackle: the ball squirts loose toward the tackler's goal.
        // Both players need a beat to recover, or the scrum never ends.
        const dirX = p.team === 'home' ? 1 : -1;
        b.owner = null;
        carrier.hasBall = false;
        carrier.kickCooldown = 25;
        p.kickCooldown = 25;
        b.vx = dirX * 3.2 + (Math.random() - 0.5) * 2;
        b.vy = (Math.random() - 0.5) * 3;
        b.z = 0; b.vz = 1.2;
        state.stats.tackles++;
        return 'tackle';
      }
    }
    return null;
  }
  for (const p of state.players) {
    if (p.kickCooldown > 0) continue;
    if (dist(p.x, p.y, b.x, b.y) < PLAYER_R + BALL_R + 4 && b.z < 14) {
      b.owner = p;
      p.hasBall = true;
      b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0;
      state.lastTouch = p.team;
      return 'pickup';
    }
  }
  return null;
}

// ------------------------------------------------------------------ movement

function movePlayer(p, mx, my, sprint) {
  const tired = p.stamina < STAMINA.tiredBelow;
  let speed = PHYSICS.playerMaxSpeed * (tired ? 0.75 : 1);
  if (sprint && p.stamina > 0) {
    speed *= PHYSICS.sprintMultiplier;
    p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain);
    p.sprinting = true;
  } else {
    p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regen);
    p.sprinting = false;
  }
  const d = Math.hypot(mx, my) || 1;
  p.vx += (mx / d) * PHYSICS.playerAccel * (speed / PHYSICS.playerMaxSpeed);
  p.vy += (my / d) * PHYSICS.playerAccel * (speed / PHYSICS.playerMaxSpeed);
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > speed) {
    p.vx = (p.vx / sp) * speed;
    p.vy = (p.vy / sp) * speed;
  }
  if (sp > 0.3) {
    p.faceX = p.vx / sp;
    p.faceY = p.vy / sp;
  }
}

function clampToPitch(p) {
  p.x = clamp(p.x, PITCH.left + PLAYER_R, PITCH.right - PLAYER_R);
  p.y = clamp(p.y, PITCH.top + PLAYER_R, PITCH.bottom - PLAYER_R);
}

// ------------------------------------------------------------------ AI

// Teammate AI: support the carrier, offer a lane, or press when defending.
function aiMove(state, p, human) {
  const b = state.ball;
  const myTeamHasIt = b.owner && b.owner.team === p.team;
  const iAmCarrier = b.owner === p;
  let tx = p.homeX;
  let ty = p.homeY;
  let sprint = false;

  if (iAmCarrier) {
    // Dribble up the alley toward goal, veering away from the press.
    const goalX = p.team === 'home' ? PITCH.right : PITCH.left;
    const press = p.team === 'home'
      ? nearestOpponent(state, p.x, p.y)
      : state.players.filter((q) => q.team === 'home').sort((a, c) => dist(a.x, a.y, p.x, p.y) - dist(c.x, c.y, p.x, p.y))[0];
    tx = goalX;
    ty = p.y + (press && Math.abs(press.y - p.y) < 60 ? (press.y > p.y ? -70 : 70) : 0);
    // AI carriers shoot when close, pass when pressed.
    if (dist(p.x, p.y, goalX, (PITCH.top + PITCH.bottom) / 2) < 260 && p.kickCooldown <= 0) {
      tryShoot(state, p);
      return;
    }
    if (press && dist(p.x, p.y, press.x, press.y) < 46 && p.kickCooldown <= 0 && Math.random() < 0.25) {
      tryPass(state, p);
      return;
    }
    sprint = p.stamina > 40 && Math.random() < 0.3;
  } else if (myTeamHasIt) {
    // Offer a passing lane: push ahead of the carrier, wide of the press.
    const carrier = b.owner;
    const fwd = p.team === 'home' ? 1 : -1;
    tx = carrier.x + fwd * (90 + p.idx * 70);
    ty = clamp(carrier.y + (p.idx === 1 ? -110 : p.idx === 2 ? 110 : 0), PITCH.top + 30, PITCH.bottom - 30);
  } else if (b.owner) {
    // Defending: nearest man presses the carrier, the rest cut the lanes.
    const carrier = b.owner;
    const mates = state.players.filter((q) => q.team === p.team && q !== p);
    const amNearest = mates.every((q) => dist(q.x, q.y, carrier.x, carrier.y) >= dist(p.x, p.y, carrier.x, carrier.y));
    if (amNearest) {
      tx = carrier.x; ty = carrier.y;
      sprint = dist(p.x, p.y, carrier.x, carrier.y) > 120 && p.stamina > 30;
    } else {
      const goalX = p.team === 'home' ? PITCH.left : PITCH.right;
      tx = (carrier.x + goalX) / 2;
      ty = (carrier.y + (PITCH.top + PITCH.bottom) / 2) / 2;
    }
  } else {
    // Loose ball: nearest chases it, others hold shape.
    const mates = state.players.filter((q) => q.team === p.team && q !== p);
    const amNearest = mates.every((q) => dist(q.x, q.y, b.x, b.y) >= dist(p.x, p.y, b.x, b.y));
    if (amNearest) {
      tx = b.x + b.vx * 6; ty = b.y + b.vy * 6;
      sprint = true;
    }
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  if (Math.hypot(dx, dy) > 6) movePlayer(p, dx, dy, sprint);
}

// ------------------------------------------------------------------ ball

function stepBall(state) {
  const b = state.ball;
  if (b.owner) {
    const o = b.owner;
    b.x = o.x + o.faceX * (PLAYER_R + BALL_R - 2);
    b.y = o.y + o.faceY * (PLAYER_R + BALL_R - 2);
    b.vx = o.vx; b.vy = o.vy;
    return;
  }
  b.x += b.vx;
  b.y += b.vy;
  b.vx *= PHYSICS.ballFriction;
  b.vy *= PHYSICS.ballFriction;
  if (Math.hypot(b.vx, b.vy) < 0.08) { b.vx = 0; b.vy = 0; }
  // The shot rises, then drops back to the dirt.
  if (b.z > 0 || b.vz !== 0) {
    b.z += b.vz;
    b.vz -= 0.22;
    if (b.z <= 0) { b.z = 0; b.vz = 0; }
  }
  // Wall bounces on the alley's long sides.
  if (b.y - BALL_R < PITCH.top && b.vy < 0) { b.y = PITCH.top + BALL_R; b.vy = -b.vy * PHYSICS.ballWallBounce; state.crowdExcite = Math.max(state.crowdExcite, 0.3); }
  if (b.y + BALL_R > PITCH.bottom && b.vy > 0) { b.y = PITCH.bottom - BALL_R; b.vy = -b.vy * PHYSICS.ballWallBounce; state.crowdExcite = Math.max(state.crowdExcite, 0.3); }
  // Trail for a ball that reads at speed.
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 10) b.trail.shift();
}

function checkGoal(state) {
  const b = state.ball;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const inMouth = Math.abs(b.y - midY) < PITCH.goalHalf - 4;
  if (b.x - BALL_R <= PITCH.left && inMouth && b.z < 40) {
    return 'away'; // ball crossed the left line: away (Biru) scores
  }
  if (b.x + BALL_R >= PITCH.right && inMouth && b.z < 40) {
    return 'home';
  }
  // End walls (outside the mouth) bounce the ball back in.
  if (b.x - BALL_R < PITCH.left) { b.x = PITCH.left + BALL_R; b.vx = -b.vx * PHYSICS.ballWallBounce; }
  if (b.x + BALL_R > PITCH.right) { b.x = PITCH.right - BALL_R; b.vx = -b.vx * PHYSICS.ballWallBounce; }
  return null;
}

function onGoal(state, scoringTeam) {
  state.score[scoringTeam]++;
  state.goalScorer = scoringTeam;
  state.phase = PHASE.GOAL;
  state.phaseT = 0;
  state.goalFlash = 1;
  state.crowdExcite = 1;
  state.message = scoringTeam === 'home' ? 'GOOOL! KAMPUNG MERAH!' : 'GOOOL! KAMPUNG BIRU!';
  state.messageT = 150;
  state.ball.vx = 0; state.ball.vy = 0;
}

// ------------------------------------------------------------------ chickens

function stepChickens(state) {
  for (const c of state.chickens) {
    c.peck += 0.05;
    const d = dist(c.x, c.y, state.ball.x, state.ball.y);
    if (d < 70) {
      c.flee = 40;
      const away = Math.atan2(c.y - state.ball.y, c.x - state.ball.x);
      c.vx = Math.cos(away) * 2.2;
      c.vy = Math.sin(away) * 2.2;
    }
    if (c.flee > 0) {
      c.flee--;
      c.x += c.vx;
      c.y += c.vy;
      c.vx *= 0.92; c.vy *= 0.92;
    } else if (Math.random() < 0.01) {
      c.x += (Math.random() - 0.5) * 14;
    }
    c.x = clamp(c.x, 90, CANVAS_W - 90);
    c.y = clamp(c.y, 40, CANVAS_H - 40);
  }
}

// ------------------------------------------------------------------ the step

export function stepMatch(state, input) {
  state.time++;
  state.crowdExcite = Math.max(0, state.crowdExcite - 0.004);
  state.goalFlash = Math.max(0, state.goalFlash - 0.01);
  if (state.messageT > 0) state.messageT--;
  stepChickens(state);

  if (state.phase === PHASE.FULLTIME) return;
  if (state.phase === PHASE.GOAL) {
    state.phaseT++;
    stepBall(state);
    if (state.phaseT > 150) {
      kickoffPositions(state, state.goalScorer === 'home' ? 'away' : 'home');
    }
    return;
  }

  if (state.phase === PHASE.KICKOFF) {
    state.phaseT++;
    if (state.phaseT > 45) state.phase = PHASE.PLAY;
  }

  // The clock only runs while the ball is live.
  if (state.phase === PHASE.PLAY) {
    state.clock -= 1 / 60;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = PHASE.FULLTIME;
      state.phaseT = 0;
      state.message = state.score.home === state.score.away
        ? 'DRAW — REMATCH AT DUSK!'
        : state.score.home > state.score.away ? 'MERAH WIN THE CUP!' : 'BIRU WIN THE CUP!';
      state.messageT = 99999;
      state.crowdExcite = 1;
      return;
    }
  }

  const human = controlledPlayer(state);
  // Human input drives the nearest home player.
  if (input && human) {
    const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (mx !== 0 || my !== 0) movePlayer(human, mx, my, input.sprint);
    else {
      human.vx *= PHYSICS.playerFriction;
      human.vy *= PHYSICS.playerFriction;
      human.stamina = Math.min(STAMINA.max, human.stamina + STAMINA.regen);
      human.sprinting = false;
    }
    if (input.passQueued && human.hasBall) { tryPass(state, human); input.passQueued = false; }
    if (input.shootQueued && human.hasBall) {
      if (input.aimX !== null) tryShoot(state, human, input.aimX, input.aimY);
      else tryShoot(state, human);
      input.shootQueued = false;
    }
    if (input.passQueued) input.passQueued = false;
    if (input.shootQueued) input.shootQueued = false;
  }

  // Everyone else plays their AI.
  for (const p of state.players) {
    if (p === human) continue;
    aiMove(state, p, human);
  }

  // Integrate movement and keep players inside the alley.
  for (const p of state.players) {
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= PHYSICS.playerFriction;
    p.vy *= PHYSICS.playerFriction;
    clampToPitch(p);
    if (p.kickCooldown > 0) p.kickCooldown--;
  }

  // Separate tangled players so the scrum reads.
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) {
      const a = state.players[i];
      const c = state.players[j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const min = PLAYER_R * 2 - 4;
      if (d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        c.x += nx * push; c.y += ny * push;
      }
    }
  }

  // The carrier dribbles the ball with them.
  stepBall(state);
  contestBall(state);

  const scorer = checkGoal(state);
  if (scorer) onGoal(state, scorer);
}

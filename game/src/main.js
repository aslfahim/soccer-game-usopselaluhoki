// main.js — the loop: wire the canvas, step the match, paint the frame,
// and play the sounds when the match turns. One clear job: run the game.

import { CANVAS_W, CANVAS_H } from './config.js';
import {
  PHASE, createMatch, stepMatch, controlledPlayer, tryPass, tryShoot,
} from './world.js';
import { renderFrame } from './render.js';
import { createInput, attachMouse, createBotInput } from './input.js';
import { stageShot, freshMatch } from './shots.js';
import {
  unlockAudio, kickSound, bounceSound, whistleSound, crowdCheer, goalHorn, passSound,
} from './audio.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const botMode = params.get('bot') === '1';

let state = shotName ? createMatch() : freshMatch();
if (shotName) stageShot(state, shotName);

const input = botMode ? createBotInput() : createInput();
if (!botMode) {
  attachMouse(canvas, input, (x, y) => {
    if (state.phase === PHASE.FULLTIME && y > 460 && y < 540) restartMatch();
  });
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });
}

function restartMatch() {
  state = freshMatch();
  whistleSound(false);
}

// The bot plays the human side so the match can be play-tested headless:
// chase the ball, pass when pressed, shoot when close.
function botDrive() {
  const human = controlledPlayer(state);
  if (!human || state.phase !== PHASE.PLAY) return;
  const b = state.ball;
  const dx = b.x - human.x;
  const dy = b.y - human.y;
  const d = Math.hypot(dx, dy) || 1;
  input.left = dx < -8;
  input.right = dx > 8;
  input.up = dy < -8;
  input.down = dy > 8;
  input.sprint = d > 140 && human.stamina > 30;
  if (human.hasBall) {
    const goalX = 1204;
    const goalD = Math.hypot(goalX - human.x, 384 - human.y);
    if (goalD < 240) input.shootQueued = true;
    else if (state.time % 240 === 0) input.passQueued = true;
  }
}

let lastPhase = state.phase;
let lastScoreHome = state.score.home;
let lastScoreAway = state.score.away;
let lastOwner = state.ball.owner;

function playTurnSounds() {
  if (state.phase === PHASE.GOAL && lastPhase !== PHASE.GOAL) {
    goalHorn();
    crowdCheer();
  }
  if (state.phase === PHASE.FULLTIME && lastPhase !== PHASE.FULLTIME) {
    whistleSound(true);
    crowdCheer();
  }
  if (state.phase === PHASE.PLAY && lastPhase === PHASE.KICKOFF) {
    whistleSound(false);
  }
  if ((state.score.home !== lastScoreHome || state.score.away !== lastScoreAway)) {
    // handled by the GOAL branch above; kept for the tally below.
  }
  if (state.ball.owner && state.ball.owner !== lastOwner) {
    // A fresh pickup after a loose ball: a soft boot thud.
    kickSound(0.5);
  }
  if (!state.ball.owner && lastOwner && state.ball.vx !== 0) {
    // A pass or shot just left the boot.
    if (Math.hypot(state.ball.vx, state.ball.vy) > 6) kickSound(1);
    else passSound();
  }
  lastPhase = state.phase;
  lastScoreHome = state.score.home;
  lastScoreAway = state.score.away;
  lastOwner = state.ball.owner;
}

function frame() {
  if (botMode) botDrive();
  if (input.restartQueued) {
    input.restartQueued = false;
    if (state.phase === PHASE.FULLTIME) restartMatch();
  }
  // In a staged screenshot the world is frozen mid-moment: the crowd
  // still bounces and the confetti still falls, but nobody plays on.
  if (!shotName) {
    stepMatch(state, input);
    playTurnSounds();
  } else {
    state.time++;
    state.crowdExcite = Math.max(0, state.crowdExcite - 0.004);
    state.goalFlash = Math.max(0, state.goalFlash - 0.01);
    if (state.phase === PHASE.GOAL || state.phase === PHASE.FULLTIME) state.phaseT++;
  }
  renderFrame(ctx, state);
  requestAnimationFrame(frame);
}

// Expose the match for debugging and for the headless play-test.
window.__kampungCup = { state, input, PHASE };
requestAnimationFrame(frame);

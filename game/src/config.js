// Kampung Cup — Street Soccer 3v3
// config.js — every tunable number of the game lives here, one clear job:
// the pitch, the teams, the match rules and the feel knobs.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The alley pitch: a narrow walled street court, goals at each end.
export const PITCH = {
  left: 76,
  right: 1204,
  top: 118,
  bottom: 648,
  goalHalf: 62, // half-height of each goal mouth
  lineWidth: 4,
};

export const MATCH_SECONDS = 120; // quick 2-minute village matches
export const BALL_R = 9;
export const PLAYER_R = 16;

export const PHYSICS = {
  ballFriction: 0.985,
  ballWallBounce: 0.72,
  playerFriction: 0.86,
  playerAccel: 0.55,
  playerMaxSpeed: 3.4,
  sprintMultiplier: 1.55,
  kickPower: 7.5,
  passPower: 6.2,
  shootPower: 11.5,
  dribblePush: 0.9,
};

// Stamina: sprinting drains it, walking and standing refill it.
export const STAMINA = {
  max: 100,
  sprintDrain: 0.55,
  regen: 0.28,
  tiredBelow: 25, // under this, top speed sags
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'MERAH',
    fullName: 'Kampung Merah',
    shirt: '#d92626',
    shorts: '#f5e6c8',
    trim: '#ffd94d',
    kit: 'sarong merah',
  },
  away: {
    key: 'away',
    name: 'BIRU',
    fullName: 'Kampung Biru',
    shirt: '#2456d8',
    shorts: '#ffe9a8',
    trim: '#7ee0ff',
    kit: 'sarong biru',
  },
};

// Shirt numbers for the three barefoot kids on each side.
export const SQUAD_NUMBERS = [7, 9, 10];

// Crowd that lines the alley: villagers on stools and chickens pecking.
export const CROWD = {
  villagersTop: 9,
  villagersBottom: 9,
  chickens: 6,
};

// Sound volumes (WebAudio, synthesized — no audio files).
export const AUDIO = {
  master: 0.5,
  kick: 0.35,
  whistle: 0.5,
  cheer: 0.6,
  bounce: 0.18,
};

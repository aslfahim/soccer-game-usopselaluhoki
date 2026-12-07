// audio.js — every sound is synthesized with WebAudio: no audio files,
// no network, just oscillators and filtered noise. One clear job.

import { AUDIO } from './config.js';

let ctx = null;
let master = null;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = AUDIO.master;
    master.connect(ctx.destination);
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function tone(freq, dur, type, vol, slideTo = null) {
  const c = ensureCtx();
  if (!c || !master) return;
  try {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g);
    g.connect(master);
    osc.start();
    osc.stop(c.currentTime + dur + 0.02);
  } catch { /* sound is garnish, never fatal */ }
}

function noiseBurst(dur, vol, filterFreq, type = 'bandpass') {
  const c = ensureCtx();
  if (!c || !master) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start();
  } catch { /* sound is garnish, never fatal */ }
}

// A boot thud: low sine drop plus a noise slap.
export function kickSound(power = 1) {
  tone(150, 0.12, 'sine', AUDIO.kick * power, 55);
  noiseBurst(0.08, AUDIO.kick * 0.7 * power, 900, 'lowpass');
}

// A wall bounce: short wooden knock.
export function bounceSound() {
  tone(220, 0.07, 'triangle', AUDIO.bounce, 140);
}

// The referee's whistle: two peeps, the second longer.
export function whistleSound(long = false) {
  tone(2350, 0.16, 'square', AUDIO.whistle * 0.35);
  setTimeout(() => tone(2350, long ? 0.7 : 0.3, 'square', AUDIO.whistle * 0.35), 200);
}

// The crowd roars: filtered noise swell with a rising cheer tone.
export function crowdCheer() {
  noiseBurst(1.6, AUDIO.cheer, 1100);
  tone(520, 0.9, 'sine', 0.12, 780);
  tone(660, 0.9, 'sine', 0.08, 990);
}

// A goal horn: the village mosque drum meets a vuvuzela.
export function goalHorn() {
  tone(196, 0.9, 'sawtooth', 0.22, 196);
  tone(294, 0.9, 'sawtooth', 0.16, 294);
  tone(98, 0.5, 'sine', 0.3, 60);
}

// A soft pluck when a pass leaves the boot.
export function passSound() {
  tone(440, 0.09, 'triangle', 0.2, 660);
}

// Chickens cluck when the ball scares them off the line.
export function chickenSound() {
  tone(700, 0.06, 'square', 0.08, 500);
  setTimeout(() => tone(750, 0.05, 'square', 0.07, 520), 90);
}

// audio.js — tiny WebAudio chimes, synthesized live so the game ships no
// sound files and loads nothing from the network. Each sigil has a pitch:
// Sun rings high, Moon hums low, Star sparkles in between.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { at = 0, dur = 0.18, type = 'sine', gain = 0.12 } = {}) {
  if (muted || !ensureContext()) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const SIGIL_NOTES = { sun: 880, moon: 440, star: 659 };

export function playCardSound(sigil, chained) {
  const base = SIGIL_NOTES[sigil] ?? 660;
  tone(base, { type: 'triangle' });
  tone(base * 1.5, { at: 0.07, dur: 0.22 });
  if (chained) tone(base * 2, { at: 0.14, dur: 0.3, gain: 0.1 });
}

export function resonanceSound() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.4, type: 'triangle' }));
}

export function hurtSound() {
  tone(196, { type: 'sawtooth', dur: 0.25, gain: 0.07 });
  tone(147, { at: 0.08, type: 'sawtooth', dur: 0.3, gain: 0.06 });
}

export function shieldSound() {
  tone(392, { type: 'sine', dur: 0.3 });
  tone(587, { at: 0.06, dur: 0.35 });
}

export function winSound() {
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { at: i * 0.13, dur: 0.55, type: 'triangle' }));
}

export function lossSound() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, { at: i * 0.18, dur: 0.5, type: 'sine' }));
}

export function clickSound() { tone(740, { dur: 0.07, gain: 0.06 }); }

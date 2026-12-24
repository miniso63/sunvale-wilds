// Tiny WebAudio synth: chimes, footsteps of the quest, a buggy hum and a
// gentle plucked melody. No audio files — everything is generated.

let ctx = null;
let master = null;
let muted = false;
let engineOsc = null;
let engineGain = null;
let musicTimer = 0;
let noteIndex = 0;

// A sunny pentatonic loop in C major.
const MELODY = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0,
  523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.18, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function sfx(name) {
  if (!ctx) return;
  if (name === 'pickup') { tone(880, 0.12, 'sine', 0.16); tone(1318, 0.18, 'sine', 0.12); }
  else if (name === 'crystal') { tone(1046, 0.3, 'triangle', 0.2); tone(1568, 0.42, 'sine', 0.16); tone(2093, 0.5, 'sine', 0.1); }
  else if (name === 'talk') tone(660, 0.09, 'triangle', 0.12, 760);
  else if (name === 'quest') { tone(587, 0.16, 'triangle', 0.18); tone(880, 0.24, 'triangle', 0.18); }
  else if (name === 'discover') { tone(784, 0.2, 'sine', 0.16); tone(1175, 0.32, 'sine', 0.14); }
  else if (name === 'door') tone(220, 0.14, 'square', 0.07, 160);
  else if (name === 'beacon') { tone(523, 0.6, 'triangle', 0.22); tone(784, 0.7, 'triangle', 0.2); tone(1046, 0.9, 'sine', 0.2); }
  else if (name === 'bump') tone(140, 0.1, 'square', 0.08, 90);
  else if (name === 'dash') tone(400, 0.16, 'sawtooth', 0.05, 900);
}

export function setEngine(on, speedRatio) {
  if (!ctx) return;
  if (on && !engineOsc) {
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth';
    engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(master);
    engineOsc.start();
  }
  if (engineOsc) {
    const target = on && !muted ? 0.035 + speedRatio * 0.03 : 0;
    engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    engineOsc.frequency.setTargetAtTime(55 + speedRatio * 95, ctx.currentTime, 0.08);
  }
}

export function updateMusic(dt, playing) {
  if (!ctx || muted || !playing) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = 0.42;
    tone(MELODY[noteIndex % MELODY.length], 0.38, 'triangle', 0.055);
    if (noteIndex % 4 === 0) tone(MELODY[noteIndex % MELODY.length] / 2, 0.8, 'sine', 0.05);
    noteIndex++;
  }
}

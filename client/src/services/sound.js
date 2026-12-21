// Lightweight Web Audio API sound effects (no external audio assets required).

let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq, duration, type = 'sine', volume = 0.08, delay = 0, slideTo = null) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playRollSound() {
  for (let i = 0; i < 4; i += 1) {
    tone(240 + i * 55 + Math.random() * 45, 0.055, 'triangle', 0.05, i * 0.045, 160);
  }
}

export function playMoveSound() {
  tone(420, 0.08, 'sine', 0.07, 0, 560);
}

export function playEnterSound() {
  tone(392, 0.1, 'triangle', 0.08, 0);
  tone(523.25, 0.14, 'triangle', 0.09, 0.07);
}

export function playCaptureSound() {
  tone(320, 0.1, 'sawtooth', 0.06, 0, 120);
  tone(220, 0.14, 'square', 0.05, 0.07, 90);
}

export function playFinishSound() {
  [523.25, 659.25, 783.99].forEach((f, i) => {
    tone(f, 0.16, 'triangle', 0.08, i * 0.075);
  });
}

export function playTooManySixesSound() {
  tone(260, 0.12, 'sawtooth', 0.05, 0, 180);
  tone(190, 0.2, 'sawtooth', 0.05, 0.1, 130);
}

export function playWinSound() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    tone(f, i === notes.length - 1 ? 0.45 : 0.15, 'triangle', 0.09, i * 0.1);
  });
}

export function playEventsSound(events = [], enabled = true) {
  if (!enabled || !events.length) return;
  const types = new Set(events.map((e) => e.type));
  if (types.has('game-over')) {
    playWinSound();
  } else if (types.has('captured')) {
    playCaptureSound();
  } else if (types.has('token-finished') || types.has('player-finished')) {
    playFinishSound();
  } else if (types.has('too-many-sixes')) {
    playTooManySixesSound();
  } else if (types.has('entered')) {
    playEnterSound();
  } else if (types.has('moved')) {
    playMoveSound();
  }
}

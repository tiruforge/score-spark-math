import { getSettings } from "@/lib/game";

const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;

let ctx: AudioContext | null = null;

function getCtx() {
  if (!ctx) ctx = new AudioCtx();
  return ctx;
}

function isSoundEnabled(): boolean {
  return getSettings().soundEnabled;
}

export function playCorrect() {
  if (!isSoundEnabled()) return;
  try {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.connect(g);
    g.connect(c.destination);
    o.type = "sine";
    o.frequency.setValueAtTime(523, c.currentTime);
    o.frequency.setValueAtTime(659, c.currentTime + 0.1);
    o.frequency.setValueAtTime(784, c.currentTime + 0.2);
    g.gain.setValueAtTime(0.3, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01, c.currentTime + 0.4);
    o.start(c.currentTime);
    o.stop(c.currentTime + 0.4);
  } catch {}
}

export function playWrong() {
  if (!isSoundEnabled()) return;
  try {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.connect(g);
    g.connect(c.destination);
    o.type = "sawtooth";
    o.frequency.setValueAtTime(300, c.currentTime);
    o.frequency.setValueAtTime(200, c.currentTime + 0.15);
    g.gain.setValueAtTime(0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01, c.currentTime + 0.3);
    o.start(c.currentTime);
    o.stop(c.currentTime + 0.3);
  } catch {}
}

export function playClick() {
  if (!isSoundEnabled()) return;
  try {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.connect(g);
    g.connect(c.destination);
    o.type = "sine";
    o.frequency.setValueAtTime(800, c.currentTime);
    g.gain.setValueAtTime(0.1, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01, c.currentTime + 0.08);
    o.start(c.currentTime);
    o.stop(c.currentTime + 0.08);
  } catch {}
}

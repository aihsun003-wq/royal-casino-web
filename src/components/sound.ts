"use client";
/** Tiny WebAudio beeps + haptics. No assets. Context created on first user tap (autoplay policy). */
let ctx: AudioContext | null = null;

export const isMuted = () =>
  typeof window !== "undefined" && localStorage.getItem("rc_muted") === "1";
export const setMuted = (m: boolean) => {
  try { localStorage.setItem("rc_muted", m ? "1" : "0"); } catch {}
};

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined" || isMuted()) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq: number, startIn: number, dur: number, type: OscillatorType = "sine", gain = 0.05) {
  const ac = ensureCtx(); if (!ac) return;
  const t0 = ac.currentTime + startIn;
  const osc = ac.createOscillator(); const g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function vibrate(pattern: number | number[]) {
  if (isMuted()) return;
  try { navigator.vibrate?.(pattern); } catch {}
}

export type SfxKind = "click" | "chip" | "spin" | "win" | "lose";
export function sfx(kind: SfxKind) {
  if (isMuted()) return;
  switch (kind) {
    case "click": tone(660, 0, 0.06, "triangle", 0.03); break;
    case "chip": tone(1320, 0, 0.05, "square", 0.02); tone(1760, 0.04, 0.06, "square", 0.02); vibrate(10); break;
    case "spin":
      [440, 554, 659, 880].forEach((f, i) => tone(f, i * 0.09, 0.12, "triangle", 0.04));
      vibrate(25); break;
    case "win":
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22, "triangle", 0.06));
      vibrate([40, 60, 40]); break;
    case "lose":
      tone(330, 0, 0.2, "sine", 0.05); tone(247, 0.16, 0.3, "sine", 0.05);
      vibrate(70); break;
  }
}

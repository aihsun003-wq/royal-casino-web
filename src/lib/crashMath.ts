/**
 * Pure math for Live Crash — shared by server (authoritative) and client
 * (display only). No imports, safe for the browser bundle.
 *
 * The multiplier grows exponentially from the server start timestamp:
 *   multiplier(t) = e^(GROWTH * t_seconds)
 * ×2 at ~4.3s, ×10 at ~14.4s, ×100 at ~28.8s.
 */
export const CRASH_GROWTH = 0.16; // per second
/** Crash points are capped so a round always ends in bounded time (~43s). */
export const CRASH_MAX_POINT = 1000;

export function crashMultiplierAtMs(elapsedMs: number): number {
  if (elapsedMs <= 0) return 1;
  return Math.exp(CRASH_GROWTH * (elapsedMs / 1000));
}

/** Milliseconds from round start until the multiplier reaches `mult`. */
export function crashMsToReach(mult: number): number {
  if (mult <= 1) return 0;
  return (Math.log(mult) / CRASH_GROWTH) * 1000;
}

/** Floor to 2 decimals — the multiplier actually paid / displayed. */
export const floor2 = (n: number) => Math.floor(n * 100) / 100;

export type CrashEvaluation =
  | { crashed: true; crashPoint: number }
  | { crashed: false; multiplier: number; payout: number };

/**
 * Authoritative cash-out evaluation.
 * - If the elapsed-time multiplier has reached the (server-stored) crash
 *   point, the round has crashed before cash-out: payout 0.
 * - Otherwise the paid multiplier is the elapsed-time multiplier, floored
 *   to 2 decimals and capped at the crash point.
 */
export function evaluateCrashCashout(p: {
  bet: number;
  elapsedMs: number;
  crashPoint: number;
}): CrashEvaluation {
  const raw = crashMultiplierAtMs(p.elapsedMs);
  if (raw >= p.crashPoint) return { crashed: true, crashPoint: p.crashPoint };
  const multiplier = floor2(Math.min(raw, p.crashPoint));
  return { crashed: false, multiplier, payout: Math.floor(p.bet * multiplier) };
}

export const isCrashedAt = (elapsedMs: number, crashPoint: number) =>
  crashMultiplierAtMs(elapsedMs) >= crashPoint;

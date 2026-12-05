import {
  CRASH_CAP,
  CRASH_GROWTH_PER_SECOND,
  CRASH_INSTANT_CHANCE,
} from './config';

// The 4% instant crash is drawn separately from the curve sample. Folding it
// into 0.96/u as well would double-count the house edge and drop RTP to ~88%.
export function sampleCrashPoint(rng: () => number, bestChance = 0): number {
  if (bestChance > 0 && rng() < bestChance) return CRASH_CAP;
  if (rng() < CRASH_INSTANT_CHANCE) return 1;
  const u = Math.max(rng(), 0.000001);
  return Math.min(CRASH_CAP, Math.max(1, 1 / u));
}

export function multiplierAt(elapsedMs: number, crashPoint: number): number {
  const curve = Math.floor(
    Math.pow(CRASH_GROWTH_PER_SECOND, Math.max(0, elapsedMs) / 1000) * 100,
  ) / 100;
  // Cap at the exact point: flooring here would leave `hasCrashed` false forever.
  return Math.min(curve, crashPoint);
}

export function hasCrashed(elapsedMs: number, crashPoint: number): boolean {
  return multiplierAt(elapsedMs, crashPoint) >= crashPoint;
}

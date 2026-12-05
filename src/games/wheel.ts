import { WHEEL_SEGMENTS } from './config';
import { pickWeighted } from './rng';

export interface WheelResult {
  index: number;
  multiplier: number;
}

export function spinWheel(rng: () => number, favorable = false): WheelResult {
  if (favorable) {
    const best = WHEEL_SEGMENTS.reduce((a, b) => (b.multiplier > a.multiplier ? b : a));
    return { index: WHEEL_SEGMENTS.indexOf(best), multiplier: best.multiplier };
  }
  const segment = pickWeighted(WHEEL_SEGMENTS, rng);
  return {
    index: WHEEL_SEGMENTS.indexOf(segment),
    multiplier: segment.multiplier,
  };
}

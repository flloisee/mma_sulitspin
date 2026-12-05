import { WHEEL_SEGMENTS } from './config';
import { pickWeighted } from './rng';

export interface WheelResult {
  index: number;
  multiplier: number;
}

export function spinWheel(rng: () => number): WheelResult {
  const segment = pickWeighted(WHEEL_SEGMENTS, rng);
  return {
    index: WHEEL_SEGMENTS.indexOf(segment),
    multiplier: segment.multiplier,
  };
}

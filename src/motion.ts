import { Easing, ReduceMotion } from 'react-native-reanimated';

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);

// Exit is faster than enter; all standard UI timing stays under 300ms.
export const DURATION = {
  press: 120,
  state: 180,
  enter: 240,
  exit: 170,
} as const;

// Apple designer spring parameters: critically damped by default, bounce only on momentum.
export const SPRING = {
  settle: { duration: 360, dampingRatio: 1, reduceMotion: ReduceMotion.System },
  momentum: { duration: 340, dampingRatio: 0.8, reduceMotion: ReduceMotion.System },
  reel: { duration: 240, dampingRatio: 0.74, reduceMotion: ReduceMotion.System },
} as const;

// Apple exponential-decay projection for velocity-aware dismissal/snapping.
export function project(velocity: number, decelerationRate = 0.998) {
  'worklet';
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

// Progressive resistance past a natural gesture boundary.
export function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  'worklet';
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

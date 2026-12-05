import { DAILY_BONUS } from './games/config';
import { dayBeforeKey, localDateKey } from './time';

export function nextBonusStreak(
  lastBonusKey: string | null,
  streak: number,
  now = Date.now(),
): number {
  if (lastBonusKey === localDateKey(now)) return streak;
  return lastBonusKey === dayBeforeKey(now) ? (streak % 7) + 1 : 1;
}

export function bonusAmount(streak: number): number {
  return DAILY_BONUS[streak - 1] ?? DAILY_BONUS[0];
}

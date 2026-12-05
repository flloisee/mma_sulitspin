import { COLOR_DICE, COLOR_OPTIONS, COLOR_PAYOUTS, type ColorId } from './config';

export interface ColorResult {
  dice: ColorId[];
  matches: number;
  multiplier: number;
}

export function rollColorDice(rng: () => number): ColorId[] {
  return Array.from({ length: COLOR_DICE }, () => {
    const index = Math.min(COLOR_OPTIONS.length - 1, Math.floor(rng() * COLOR_OPTIONS.length));
    return COLOR_OPTIONS[index]!.id;
  });
}

export function rollColors(
  pick: ColorId,
  rng: () => number,
  bestChance = 0,
): ColorResult {
  const dice =
    bestChance > 0 && rng() < bestChance ? [pick, pick, pick] : rollColorDice(rng);
  const matches = dice.filter((color) => color === pick).length;
  return { dice, matches, multiplier: COLOR_PAYOUTS[matches] ?? 0 };
}

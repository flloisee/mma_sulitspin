import { COLOR_DICE, COLOR_OPTIONS, COLOR_PAYOUTS, type ColorId } from './config';

export interface ColorResult {
  dice: ColorId[];
  matches: number;
  multiplier: number;
}

export function rollColors(pick: ColorId, rng: () => number): ColorResult {
  const dice: ColorId[] = [];
  for (let i = 0; i < COLOR_DICE; i += 1) {
    const index = Math.min(COLOR_OPTIONS.length - 1, Math.floor(rng() * COLOR_OPTIONS.length));
    dice.push(COLOR_OPTIONS[index]!.id);
  }
  const matches = dice.filter((color) => color === pick).length;
  return { dice, matches, multiplier: COLOR_PAYOUTS[matches] ?? 0 };
}

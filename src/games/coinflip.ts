import { COINFLIP_PAYOUT, COINFLIP_WIN_CHANCE } from './config';

export type CoinSide = 'heads' | 'tails';

export interface CoinResult {
  side: CoinSide;
  win: boolean;
  multiplier: number;
}

export function flipCoin(
  pick: CoinSide,
  rng: () => number,
  bestChance = 0,
): CoinResult {
  const win = rng() < (bestChance > 0 ? bestChance : COINFLIP_WIN_CHANCE);
  return {
    side: win ? pick : pick === 'heads' ? 'tails' : 'heads',
    win,
    multiplier: win ? COINFLIP_PAYOUT : 0,
  };
}

import { COINFLIP_PAYOUT, COINFLIP_WIN_CHANCE } from './config';

export type CoinSide = 'heads' | 'tails';

export interface CoinResult {
  side: CoinSide;
  win: boolean;
  multiplier: number;
}

export function flipCoin(pick: CoinSide, rng: () => number): CoinResult {
  const win = rng() < COINFLIP_WIN_CHANCE;
  return {
    side: win ? pick : pick === 'heads' ? 'tails' : 'heads',
    win,
    multiplier: win ? COINFLIP_PAYOUT : 0,
  };
}

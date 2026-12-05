import { SLOT_SYMBOLS, type SlotSymbolId } from './config';
import { pickWeighted } from './rng';

export interface SlotsResult {
  symbols: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
  multiplier: number;
}

export function randomSlotSymbol(rng: () => number): SlotSymbolId {
  return pickWeighted(SLOT_SYMBOLS, rng).id;
}

export function spinSlots(rng: () => number, bestChance = 0): SlotsResult {
  if (bestChance > 0 && rng() < bestChance) {
    const best = SLOT_SYMBOLS.reduce((a, b) => (b.payout > a.payout ? b : a));
    return { symbols: [best.id, best.id, best.id], multiplier: best.payout };
  }
  const spin = () => pickWeighted(SLOT_SYMBOLS, rng);
  const symbols = [spin(), spin(), spin()] as const;
  const first = symbols[0];
  const win = symbols.every((symbol) => symbol.id === first.id);
  return {
    symbols: [symbols[0].id, symbols[1].id, symbols[2].id],
    multiplier: win ? first.payout : 0,
  };
}

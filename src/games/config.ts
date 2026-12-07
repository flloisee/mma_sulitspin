export type GameId = 'wheel' | 'slots' | 'color' | 'crash' | 'coinflip';

export interface GameMeta {
  id: GameId;
  name: string;
  tagline: string;
  hint: string;
  min: number;
  max: number;
}

export const GAME_CONFIG: Record<GameId, GameMeta> = {
  wheel: {
    id: 'wheel',
    name: 'Sulit Wheel',
    tagline: 'Spin for up to 50x',
    hint: 'Pick a stake and spin · Pays 1x to 50x',
    min: 10,
    max: 2000,
  },
  slots: {
    id: 'slots',
    name: 'Sulit Slots',
    tagline: 'Match 3 · Up to 250x',
    hint: '3-of-a-kind wins · Cherry 8x, Lemon 13x, Bell 22x, Diamond 55x, Seven 250x',
    min: 10,
    max: 1000,
  },
  color: {
    id: 'color',
    name: 'Perya Color',
    tagline: '3 dice · Up to 4x',
    hint: '1, 2, or 3 matching dice pay 2x, 3x, or 4x',
    min: 10,
    max: 1000,
  },
  crash: {
    id: 'crash',
    name: 'Crash',
    tagline: 'Cash out before crash',
    hint: 'Multiplier climbs live · Cash out before it crashes · Up to 50x',
    min: 20,
    max: 1000,
  },
  coinflip: {
    id: 'coinflip',
    name: 'Coin Flip',
    tagline: 'Heads or tails · 2x',
    hint: 'Call the side to win 2x instantly',
    min: 10,
    max: 500,
  },
};

export interface WheelSegment {
  multiplier: number;
  weight: number;
}

// 16 weighted slices covering the visual wheel. Total weight 10000.
export const WHEEL_SEGMENTS: readonly WheelSegment[] = [
  { multiplier: 1, weight: 1200 },
  { multiplier: 0, weight: 533 },
  { multiplier: 2, weight: 500 },
  { multiplier: 1, weight: 1200 },
  { multiplier: 0, weight: 533 },
  { multiplier: 3, weight: 250 },
  { multiplier: 1, weight: 1200 },
  { multiplier: 5, weight: 70 },
  { multiplier: 0, weight: 533 },
  { multiplier: 1, weight: 1200 },
  { multiplier: 2, weight: 500 },
  { multiplier: 10, weight: 15 },
  { multiplier: 0, weight: 532 },
  { multiplier: 1, weight: 1200 },
  { multiplier: 50, weight: 2 },
  { multiplier: 0, weight: 532 },
];

export type SlotSymbolId = 'cherry' | 'lemon' | 'bell' | 'diamond' | 'seven';

export interface SlotSymbol {
  id: SlotSymbolId;
  label: string;
  color: string;
  weight: number;
  payout: number;
}

export const SLOT_SYMBOLS: readonly SlotSymbol[] = [
  { id: 'cherry', label: 'Cherry', color: '#E45757', weight: 35, payout: 8 },
  { id: 'lemon', label: 'Lemon', color: '#F4C95D', weight: 25, payout: 13 },
  { id: 'bell', label: 'Bell', color: '#F08A4B', weight: 20, payout: 22 },
  { id: 'diamond', label: 'Diamond', color: '#5AA9E6', weight: 15, payout: 55 },
  { id: 'seven', label: 'Seven', color: '#E5A924', weight: 5, payout: 250 },
];

export type ColorId = 'red' | 'blue' | 'green' | 'yellow' | 'violet' | 'orange';

export interface ColorOption {
  id: ColorId;
  label: string;
  hex: string;
}

export const COLOR_OPTIONS: readonly ColorOption[] = [
  { id: 'red', label: 'Red', hex: '#E45757' },
  { id: 'blue', label: 'Blue', hex: '#5AA9E6' },
  { id: 'green', label: 'Green', hex: '#47D18A' },
  { id: 'yellow', label: 'Yellow', hex: '#F4C95D' },
  { id: 'violet', label: 'Violet', hex: '#8B7CF6' },
  { id: 'orange', label: 'Orange', hex: '#F08A4B' },
];

export const COLOR_PAYOUTS = [0, 2, 3, 4] as const;
export const COLOR_DICE = 3;

export const CRASH_INSTANT_CHANCE = 0.04;
export const CRASH_CAP = 50;
export const CRASH_GROWTH_PER_SECOND = 1.15;

export const COINFLIP_WIN_CHANCE = 0.47;
export const COINFLIP_PAYOUT = 2;

// The first N rounds bias each round toward the game's best outcome.
export const BEGINNER_ROUNDS = 10;
export const BEGINNER_BEST_CHANCE = 0.75;
export const beginnerBestChance = (roundsPlayed: number) =>
  roundsPlayed < BEGINNER_ROUNDS ? BEGINNER_BEST_CHANCE : 0;
export const WELCOME_BONUS = 100;
export const DAILY_BONUS = [20, 30, 40, 50, 70, 100, 150] as const;
export const LEDGER_CAP = 200;

export const JACKPOT_BASE = 1_250_000;
export const JACKPOT_PER_SECOND = 3;

export const VIP_TIERS = [
  { name: 'Bronze', minWagered: 0 },
  { name: 'Silver', minWagered: 5_000 },
  { name: 'Gold', minWagered: 20_000 },
  { name: 'Platinum', minWagered: 50_000 },
  { name: 'Diamond', minWagered: 150_000 },
] as const;

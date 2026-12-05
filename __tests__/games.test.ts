import { describe, expect, test } from '@jest/globals';
import { spinWheel } from '../src/games/wheel';
import { spinSlots } from '../src/games/slots';
import { rollColors } from '../src/games/color';
import { hasCrashed, multiplierAt, sampleCrashPoint } from '../src/games/crash';
import { flipCoin } from '../src/games/coinflip';
import {
  CRASH_CAP,
  CRASH_GROWTH_PER_SECOND,
  SLOT_SYMBOLS,
  WHEEL_SEGMENTS,
  beginnerBestChance,
} from '../src/games/config';

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scripted(...values: number[]): () => number {
  let index = 0;
  return () => values[index++] ?? 0;
}

describe('wheel', () => {
  test('visible table is one jackpot slice among 16 weighted segments', () => {
    expect(WHEEL_SEGMENTS).toHaveLength(16);
    expect(WHEEL_SEGMENTS.filter((s) => s.multiplier === 50)).toHaveLength(1);
  });

  test('returns the slice that owns the roll', () => {
    expect(spinWheel(scripted(0))).toEqual({ index: 0, multiplier: 1 });
    expect(spinWheel(scripted(0.999999)).multiplier).toBe(0);
  });

  test('expected return sits in the 94% band', () => {
    const rng = seeded(7);
    let total = 0;
    const rounds = 100_000;
    for (let i = 0; i < rounds; i += 1) {
      total += spinWheel(rng).multiplier;
    }
    expect(total / rounds).toBeGreaterThan(0.92);
    expect(total / rounds).toBeLessThan(0.96);
  });
});

describe('slots', () => {
  test('pays only three of a kind, using the config payout', () => {
    expect(spinSlots(scripted(0.1, 0.1, 0.1)).multiplier).toBe(8);
    expect(spinSlots(scripted(0.96, 0.96, 0.96)).multiplier).toBe(250);
    expect(spinSlots(scripted(0.1, 0.1, 0.5)).multiplier).toBe(0);
  });

  test('symbols come from the shared table', () => {
    const ids = SLOT_SYMBOLS.map((symbol) => symbol.id);
    for (const id of spinSlots(seeded(3)).symbols) {
      expect(ids).toContain(id);
    }
  });

  test('expected return sits in the 94% band', () => {
    const rng = seeded(11);
    let total = 0;
    const rounds = 100_000;
    for (let i = 0; i < rounds; i += 1) {
      total += spinSlots(rng).multiplier;
    }
    expect(total / rounds).toBeGreaterThan(0.92);
    expect(total / rounds).toBeLessThan(0.96);
  });
});

describe('color game', () => {
  test('pays 2x, 3x, 4x for one, two, three matches', () => {
    expect(rollColors('red', scripted(0.2, 0.3, 0.4)).matches).toBe(0);
    expect(rollColors('red', scripted(0.0, 0.2, 0.2)).multiplier).toBe(2);
    expect(rollColors('red', scripted(0.0, 0.0, 0.34)).multiplier).toBe(3);
    expect(rollColors('red', scripted(0.0, 0.1, 0.15)).multiplier).toBe(4);
  });

  test('expected return is about 92%', () => {
    const rng = seeded(5);
    let total = 0;
    const rounds = 60_000;
    for (let i = 0; i < rounds; i += 1) {
      total += rollColors('red', rng).multiplier;
    }
    expect(total / rounds).toBeGreaterThan(0.90);
    expect(total / rounds).toBeLessThan(0.94);
  });
});

describe('crash', () => {
  test('instant crash is drawn separately', () => {
    expect(sampleCrashPoint(scripted(0.01, 0.5))).toBe(1);
    expect(sampleCrashPoint(scripted(0.5, 0.5))).toBe(2);
    expect(sampleCrashPoint(scripted(0.5, 0.001))).toBe(CRASH_CAP);
    expect(sampleCrashPoint(scripted(0.5, 0.9999))).toBeGreaterThanOrEqual(1);
  });

  test('multiplier follows wall-clock time and stops at the crash point', () => {
    expect(multiplierAt(0, 10)).toBe(1);
    expect(multiplierAt(1000, 10)).toBeGreaterThanOrEqual(1.14);
    expect(multiplierAt(1000, 10)).toBeLessThanOrEqual(CRASH_GROWTH_PER_SECOND);
    expect(multiplierAt(2000, 10)).toBeGreaterThan(multiplierAt(1000, 10));
    expect(multiplierAt(60_000, 3)).toBe(3);
    expect(hasCrashed(0, 1)).toBe(true);
    expect(hasCrashed(0, 2)).toBe(false);
  });

  test('a crash point between hundredths still crashes', () => {
    const point = sampleCrashPoint(scripted(0.5, 0.3));
    expect(point).toBeGreaterThan(3);
    expect(hasCrashed(0, point)).toBe(false);
    expect(hasCrashed(60_000, point)).toBe(true);
    expect(multiplierAt(60_000, point)).toBe(point);
  });

  test('cash-out at 2x returns 96%', () => {
    const rng = seeded(13);
    let total = 0;
    const rounds = 100_000;
    for (let i = 0; i < rounds; i += 1) {
      total += sampleCrashPoint(rng) >= 2 ? 2 : 0;
    }
    expect(total / rounds).toBeGreaterThan(0.95);
    expect(total / rounds).toBeLessThan(0.97);
  });
});

describe('coin flip', () => {
  test('47% win chance pays 2x', () => {
    expect(flipCoin('heads', scripted(0.469))).toEqual({
      side: 'heads',
      win: true,
      multiplier: 2,
    });
    expect(flipCoin('heads', scripted(0.47))).toEqual({
      side: 'tails',
      win: false,
      multiplier: 0,
    });
    expect(flipCoin('tails', scripted(0.47)).side).toBe('heads');
  });

  test('expected return is 94%', () => {
    const rng = seeded(17);
    let total = 0;
    const rounds = 100_000;
    for (let i = 0; i < rounds; i += 1) {
      total += flipCoin('heads', rng).multiplier;
    }
    expect(total / rounds).toBeGreaterThan(0.93);
    expect(total / rounds).toBeLessThan(0.95);
  });
});

describe('beginner rounds', () => {
  test('every game returns its best outcome when chance is 100%', () => {
    expect(spinWheel(() => 0.9, 1).multiplier).toBe(50);
    expect(spinSlots(() => 0.9, 1)).toEqual({
      symbols: ['seven', 'seven', 'seven'],
      multiplier: 250,
    });
    expect(rollColors('blue', () => 0.9, 1)).toEqual({
      dice: ['blue', 'blue', 'blue'],
      matches: 3,
      multiplier: 4,
    });
    expect(sampleCrashPoint(() => 0.9, 1)).toBe(CRASH_CAP);
    expect(flipCoin('tails', () => 0.9, 1)).toEqual({
      side: 'tails',
      win: true,
      multiplier: 2,
    });
  });

  test('a failed favor roll falls back to normal RNG', () => {
    expect(spinWheel(scripted(0.9, 0), 0.75)).toEqual({ index: 0, multiplier: 1 });
    expect(spinSlots(scripted(0.9, 0.1, 0.1, 0.5), 0.75).multiplier).toBe(0);
    expect(rollColors('red', scripted(0.9, 0.2, 0.3, 0.4), 0.75).matches).toBe(0);
    expect(sampleCrashPoint(scripted(0.9, 0.5, 0.5), 0.75)).toBe(2);
  });

  test('a coin flip in the beginner window wins 75% of the time', () => {
    expect(flipCoin('heads', scripted(0.749), 0.75).win).toBe(true);
    expect(flipCoin('heads', scripted(0.75), 0.75).win).toBe(false);
  });

  test('the favored outcome lands about 75% of the time', () => {
    const rng = seeded(23);
    let hits = 0;
    for (let i = 0; i < 10_000; i += 1) {
      if (spinWheel(rng, 0.75).multiplier === 50) hits += 1;
    }
    expect(hits / 10_000).toBeGreaterThan(0.74);
    expect(hits / 10_000).toBeLessThan(0.76);
  });

  test('the favor lasts ten rounds', () => {
    expect(beginnerBestChance(9)).toBe(0.75);
    expect(beginnerBestChance(10)).toBe(0);
  });
});

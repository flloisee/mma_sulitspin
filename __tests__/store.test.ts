import { describe, expect, test } from '@jest/globals';
import type { StateStorage } from 'zustand/middleware';
import { createSulitspinStore, hydrateStore } from '../src/store/store';

const DAY = 24 * 60 * 60 * 1000;
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(start = new Date(2026, 0, 15, 12).getTime()) {
  const map = new Map<string, string>();
  const storage: StateStorage = {
    getItem: async (key) => map.get(key) ?? null,
    setItem: async (key, value) => {
      map.set(key, value);
    },
    removeItem: async (key) => {
      map.delete(key);
    },
  };
  let clock = start;
  const store = createSulitspinStore(storage, { now: () => clock });
  return {
    store,
    storage,
    advance: (ms: number) => {
      clock += ms;
    },
    setClock: (ts: number) => {
      clock = ts;
    },
  };
}

describe('registration', () => {
  test('credits the welcome bonus and derives a display name', () => {
    const { store } = setup();
    store.getState().register('09171236789');
    const state = store.getState();
    expect(state.session).toEqual(
      expect.objectContaining({
        mobile: '09171236789',
        displayName: 'Player 6789',
      }),
    );
    expect(state.wallet.balance).toBe(100);
    expect(state.ledger).toHaveLength(1);
    expect(state.ledger[0]).toEqual(
      expect.objectContaining({ kind: 'bonus', amount: 100, balanceAfter: 100 }),
    );
  });

  test('rejects malformed numbers and double registration', () => {
    const { store } = setup();
    expect(() => store.getState().register('12345')).toThrow();
    store.getState().register('09171236789');
    expect(() => store.getState().register('09171236789')).toThrow();
    expect(store.getState().wallet.balance).toBe(100);
  });
});

describe('wallet', () => {
  test('deposit and withdraw move whole pesos and stay non-negative', () => {
    const { store } = setup();
    store.getState().register('09171236789');
    store.getState().deposit(500, 'GCash');
    expect(store.getState().wallet.balance).toBe(600);
    expect(store.getState().wallet.lifetimeDeposited).toBe(500);
    store.getState().withdraw(600, 'Maya');
    expect(store.getState().wallet.balance).toBe(0);
    expect(() => store.getState().withdraw(1, 'Maya')).toThrow();
    expect(() => store.getState().deposit(0, 'Maya')).toThrow();
    expect(() => store.getState().deposit(1.5, 'Maya')).toThrow();
    expect(store.getState().wallet.balance).toBe(0);
  });

  test('history is capped at 200 entries', () => {
    const { store } = setup();
    store.getState().register('09171236789');
    for (let i = 0; i < 205; i += 1) {
      store.getState().deposit(1, 'GCash');
    }
    expect(store.getState().ledger).toHaveLength(200);
  });
});

describe('rounds', () => {
  test('rejects bad stakes, overdrafts and a second pending round', () => {
    const { store } = setup();
    store.getState().register('09171236789');
    expect(store.getState().beginRound({ game: 'wheel', stake: 5 })).toEqual({
      error: 'invalid-stake',
    });
    expect(store.getState().beginRound({ game: 'wheel', stake: 10.5 })).toEqual({
      error: 'invalid-stake',
    });
    expect(store.getState().beginRound({ game: 'wheel', stake: 200 })).toEqual({
      error: 'insufficient',
    });
    expect(store.getState().beginRound({ game: 'wheel', stake: 20 })).toHaveProperty('id');
    expect(store.getState().beginRound({ game: 'wheel', stake: 20 })).toEqual({
      error: 'busy',
    });
    expect(store.getState().wallet.balance).toBe(80);
  });

  test('finish credits payout, updates stats, and is idempotent', () => {
    const { store } = setup();
    store.getState().register('09171236789');
    const started = store.getState().beginRound({
      game: 'wheel',
      stake: 40,
      payout: 120,
    });
    if (!('id' in started)) throw new Error('round did not start');
    const txn = store.getState().finishRound(started.id);
    expect(txn).toEqual(
      expect.objectContaining({
        kind: 'round',
        game: 'wheel',
        amount: 80,
        stake: 40,
        payout: 120,
        balanceAfter: 180,
      }),
    );
    const wallet = store.getState().wallet;
    expect(wallet.balance).toBe(180);
    expect(wallet.lifetimeWagered).toBe(40);
    expect(wallet.lifetimeWon).toBe(120);
    expect(wallet.biggestWin).toBe(120);
    expect(wallet.roundsPlayed).toBe(1);
    expect(wallet.pending).toBeNull();
    expect(store.getState().finishRound(started.id)).toEqual(txn);
    expect(store.getState().wallet.balance).toBe(180);
  });

  test('an abandoned instant round settles with its stored payout on hydration', async () => {
    const first = setup();
    first.store.getState().register('09171236789');
    first.store.getState().beginRound({ game: 'wheel', stake: 40, payout: 120 });
    await flush();

    const second = createSulitspinStore(first.storage, {
      now: () => new Date(2026, 0, 15, 12).getTime(),
    });
    await hydrateStore(second);
    expect(second.getState().wallet.balance).toBe(180);
    expect(second.getState().wallet.pending).toBeNull();
    expect(second.getState().ledger[0]).toEqual(
      expect.objectContaining({ kind: 'round', amount: 80, payout: 120 }),
    );
    expect(second.getState().hydrated).toBe(true);
  });

  test('an abandoned crash round settles as a loss on hydration', async () => {
    const first = setup();
    first.store.getState().register('09171236789');
    first.store.getState().beginRound({ game: 'crash', stake: 100 });
    await flush();

    const second = createSulitspinStore(first.storage, {
      now: () => new Date(2026, 0, 15, 12).getTime(),
    });
    await hydrateStore(second);
    expect(second.getState().wallet.balance).toBe(0);
    expect(second.getState().wallet.pending).toBeNull();
    expect(second.getState().ledger[0]).toEqual(
      expect.objectContaining({ kind: 'round', amount: -100, payout: 0 }),
    );
  });
});

describe('daily bonus', () => {
  test('pays once per local day and grows the streak', () => {
    const { store, advance } = setup();
    store.getState().register('09171236789');
    expect(store.getState().claimDailyBonus()).toEqual({ amount: 20, streak: 1 });
    expect(store.getState().wallet.balance).toBe(120);
    expect(store.getState().claimDailyBonus()).toEqual({ amount: 0, streak: 1 });
    advance(DAY);
    expect(store.getState().claimDailyBonus()).toEqual({ amount: 30, streak: 2 });
    expect(store.getState().wallet.bonusStreak).toBe(2);
  });

  test('resets the streak after a missed day and wraps after day seven', () => {
    const { store, advance } = setup();
    store.getState().register('09171236789');
    for (let day = 1; day <= 7; day += 1) {
      const claim = store.getState().claimDailyBonus();
      expect(claim.streak).toBe(day);
      advance(DAY);
    }
    expect(store.getState().claimDailyBonus()).toEqual({ amount: 20, streak: 1 });
    advance(2 * DAY);
    expect(store.getState().claimDailyBonus()).toEqual({ amount: 20, streak: 1 });
  });
});

describe('settings and reset', () => {
  test('toggles persist, except hideBalance resets to true on launch', async () => {
    const first = setup();
    first.store.getState().register('09171236789');
    first.store.getState().setHaptics(false);
    first.store.getState().setHideBalance(false);
    first.store.getState().setTheme('dark');
    await flush();

    const second = createSulitspinStore(first.storage, { now: () => Date.now() });
    await hydrateStore(second);
    expect(second.getState().settings).toEqual({
      haptics: false,
      hideBalance: true,
      theme: 'dark',
    });
  });

  test('reset clears the session, wallet and ledger', async () => {
    const { store } = setup();
    store.getState().register('09171236789');
    store.getState().deposit(500, 'GCash');
    const round = store.getState().beginRound({ game: 'wheel', stake: 10, payout: 0 });
    if ('error' in round) throw new Error('round did not start');
    store.getState().finishRound(round.id);
    expect(store.getState().wallet.roundsPlayed).toBe(1);
    await store.getState().resetDemo();
    expect(store.getState().session).toBeNull();
    expect(store.getState().wallet.balance).toBe(0);
    expect(store.getState().wallet.roundsPlayed).toBe(0);
    expect(store.getState().ledger).toEqual([]);
    await flush();
    expect(store.getState().settings).toEqual({
      haptics: true,
      hideBalance: true,
      theme: 'light',
    });
  });
});

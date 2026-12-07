import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { bonusAmount, nextBonusStreak } from '../bonus';
import {
  GAME_CONFIG,
  LEDGER_CAP,
  WELCOME_BONUS,
  type GameId,
} from '../games/config';
import { localDateKey } from '../time';
import type { ThemeMode } from '../theme';
import { isValidMobile } from '../validation';

export interface PendingRound {
  id: string;
  game: GameId;
  stake: number;
  payout: number | null;
  startedAt: number;
}

export interface Wallet {
  balance: number;
  lifetimeDeposited: number;
  lifetimeWagered: number;
  lifetimeWon: number;
  biggestWin: number;
  roundsPlayed: number;
  lastBonusKey: string | null;
  bonusStreak: number;
  pending: PendingRound | null;
}

export type TxnKind = 'deposit' | 'withdraw' | 'bonus' | 'round';

export interface Txn {
  id: string;
  kind: TxnKind;
  game?: GameId;
  amount: number;
  stake: number;
  payout: number;
  balanceAfter: number;
  at: number;
}

export interface Settings {
  haptics: boolean;
  hideBalance: boolean;
  theme: ThemeMode;
}

export interface Player {
  mobile: string;
  displayName: string;
  createdAt: number;
}

export interface StoreState {
  session: Player | null;
  wallet: Wallet;
  ledger: Txn[];
  settings: Settings;
  hydrated: boolean;
}

export type BeginRoundResult =
  | { id: string }
  | { error: 'busy' | 'insufficient' | 'invalid-stake' };

export interface StoreActions {
  register: (mobile: string) => void;
  claimDailyBonus: () => { amount: number; streak: number };
  deposit: (amount: number, method: string) => void;
  withdraw: (amount: number, method: string) => void;
  beginRound: (input: {
    game: GameId;
    stake: number;
    payout?: number;
  }) => BeginRoundResult;
  finishRound: (id: string, payoutOverride?: number) => Txn;
  settlePending: () => Txn | null;
  setHaptics: (on: boolean) => void;
  setHideBalance: (on: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  setHydrated: () => void;
  resetDemo: () => Promise<void>;
}

export type SulitspinState = StoreState & StoreActions;

const emptyWallet = (): Wallet => ({
  balance: 0,
  lifetimeDeposited: 0,
  lifetimeWagered: 0,
  lifetimeWon: 0,
  biggestWin: 0,
  roundsPlayed: 0,
  lastBonusKey: null,
  bonusStreak: 0,
  pending: null,
});

const defaultSettings = (): Settings => ({
  haptics: true,
  hideBalance: true,
  theme: 'light',
});

const assertAmount = (amount: number) => {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error('Amount must be a positive whole peso value');
  }
};

export interface StoreOptions {
  now?: () => number;
}

export function createSulitspinStore(
  storage: StateStorage,
  options: StoreOptions = {},
) {
  const now = options.now ?? (() => Date.now());
  let sequence = 0;
  const newId = (prefix: string) =>
    `${prefix}_${now().toString(36)}_${(sequence += 1).toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;

  return create<SulitspinState>()(
    persist(
      (set, get) => ({
        session: null,
        wallet: emptyWallet(),
        ledger: [],
        settings: defaultSettings(),
        hydrated: false,

        register: (mobile) => {
          if (!isValidMobile(mobile)) throw new Error('Invalid mobile number');
          if (get().session) throw new Error('Already registered');
          const at = now();
          const bonus: Txn = {
            id: newId('bonus'),
            kind: 'bonus',
            amount: WELCOME_BONUS,
            stake: 0,
            payout: WELCOME_BONUS,
            balanceAfter: WELCOME_BONUS,
            at,
          };
          set({
            session: {
              mobile,
              displayName: `Player ${mobile.slice(-4)}`,
              createdAt: at,
            },
            wallet: { ...emptyWallet(), balance: WELCOME_BONUS },
            ledger: [bonus],
          });
        },

        claimDailyBonus: () => {
          const wallet = get().wallet;
          const at = now();
          const today = localDateKey(at);
          if (wallet.lastBonusKey === today) {
            return { amount: 0, streak: wallet.bonusStreak };
          }
          const streak = nextBonusStreak(wallet.lastBonusKey, wallet.bonusStreak, at);
          const amount = bonusAmount(streak);
          const balance = wallet.balance + amount;
          const txn: Txn = {
            id: newId('bonus'),
            kind: 'bonus',
            amount,
            stake: 0,
            payout: amount,
            balanceAfter: balance,
            at,
          };
          set({
            wallet: { ...wallet, balance, lastBonusKey: today, bonusStreak: streak },
            ledger: [txn, ...get().ledger].slice(0, LEDGER_CAP),
          });
          return { amount, streak };
        },

        deposit: (amount, _method) => {
          assertAmount(amount);
          const wallet = get().wallet;
          const balance = wallet.balance + amount;
          const txn: Txn = {
            id: newId('deposit'),
            kind: 'deposit',
            amount,
            stake: 0,
            payout: amount,
            balanceAfter: balance,
            at: now(),
          };
          set({
            wallet: {
              ...wallet,
              balance,
              lifetimeDeposited: wallet.lifetimeDeposited + amount,
            },
            ledger: [txn, ...get().ledger].slice(0, LEDGER_CAP),
          });
        },

        withdraw: (amount, _method) => {
          assertAmount(amount);
          const wallet = get().wallet;
          if (amount > wallet.balance) throw new Error('Insufficient balance');
          const balance = wallet.balance - amount;
          const txn: Txn = {
            id: newId('withdraw'),
            kind: 'withdraw',
            amount: -amount,
            stake: 0,
            payout: 0,
            balanceAfter: balance,
            at: now(),
          };
          set({
            wallet: { ...wallet, balance },
            ledger: [txn, ...get().ledger].slice(0, LEDGER_CAP),
          });
        },

        beginRound: ({ game, stake, payout }) => {
          const meta = GAME_CONFIG[game];
          if (!Number.isInteger(stake) || stake < meta.min || stake > meta.max) {
            return { error: 'invalid-stake' };
          }
          const wallet = get().wallet;
          if (wallet.pending) return { error: 'busy' };
          if (stake > wallet.balance) return { error: 'insufficient' };
          const id = newId('round');
          set({
            wallet: {
              ...wallet,
              balance: wallet.balance - stake,
              pending: {
                id,
                game,
                stake,
                payout:
                  payout === undefined ? null : Math.max(0, Math.floor(payout)),
                startedAt: now(),
              },
            },
          });
          return { id };
        },

        finishRound: (id, payoutOverride) => {
          const settled = get().ledger.find((txn) => txn.id === id);
          if (settled) return settled;
          const wallet = get().wallet;
          const pending = wallet.pending;
          if (!pending || pending.id !== id) {
            throw new Error('No matching pending round');
          }
          const payout = Math.max(
            0,
            Math.floor(payoutOverride ?? pending.payout ?? 0),
          );
          const balance = wallet.balance + payout;
          const txn: Txn = {
            id,
            kind: 'round',
            game: pending.game,
            amount: payout - pending.stake,
            stake: pending.stake,
            payout,
            balanceAfter: balance,
            at: now(),
          };
          set({
            wallet: {
              ...wallet,
              balance,
              lifetimeWagered: wallet.lifetimeWagered + pending.stake,
              lifetimeWon: wallet.lifetimeWon + payout,
              biggestWin: Math.max(wallet.biggestWin, payout),
              roundsPlayed: wallet.roundsPlayed + 1,
              pending: null,
            },
            ledger: [txn, ...get().ledger].slice(0, LEDGER_CAP),
          });
          return txn;
        },

        settlePending: () => {
          const wallet = get().wallet;
          if (wallet.pending) {
            const txn = get().finishRound(
              wallet.pending.id,
              wallet.pending.payout ?? 0,
            );
            const after = get().wallet;
            if (after.balance < 0) {
              set({ wallet: { ...after, balance: 0 } });
            }
            return txn;
          }
          if (wallet.balance < 0) {
            set({ wallet: { ...wallet, balance: 0 } });
          }
          return null;
        },

        setHaptics: (on) => set({ settings: { ...get().settings, haptics: on } }),

        setHideBalance: (on) =>
          set({ settings: { ...get().settings, hideBalance: on } }),

        setTheme: (theme) => set({ settings: { ...get().settings, theme } }),

        setHydrated: () => set({ hydrated: true }),

        resetDemo: async () => {
          set({
            session: null,
            wallet: emptyWallet(),
            ledger: [],
            settings: defaultSettings(),
            hydrated: true,
          });
        },
      }),
      {
        name: 'sulitspin.v1',
        version: 1,
        storage: createJSONStorage(() => storage),
        skipHydration: true,
        partialize: (state) => ({
          session: state.session,
          wallet: state.wallet,
          ledger: state.ledger,
          settings: state.settings,
        }),
        merge: (persisted, current) => {
          const p = (persisted ?? {}) as Partial<StoreState>;
          return {
            ...current,
            ...p,
            settings: {
              ...current.settings,
              ...p.settings,
              // Always mask balance on app start regardless of last session
              hideBalance: true,
            },
          };
        },
      },
    ),
  );
}

export type SulitspinStore = ReturnType<typeof createSulitspinStore>;

export async function hydrateStore(store: SulitspinStore): Promise<void> {
  await store.persist.rehydrate();
  store.getState().settlePending();
  store.getState().setHydrated();
}

# SulitSpin

Offline Expo/React Native casino app. No backend, no network calls. All state lives in AsyncStorage.

## Commands

```bash
npm install
npx expo start                 # Expo Go; scan QR
npm run typecheck              # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm test                       # jest-expo
npm test -- store.test.ts      # one suite
npx expo start --ios           # simulator; --android also exists
```

No lint, formatter, CI, or pre-commit config. `npm run export` writes iOS export to `dist/` (generated, do not edit).

## Architecture

- Routes are file-based under `app/`. `app/_layout.tsx` gates screens with `Stack.Protected` on `session`; **a new screen must be registered there**, and a new tab in `app/(tabs)/_layout.tsx`.
- `app/game/*.tsx` are thin UI. Game logic lives in `src/games/*.ts`, pure and deterministic: every evaluator takes `rng: () => number` and an optional `bestChance` (beginner favor), so tests drive them with scripted/seeded RNG. The UI passes `Math.random`.
- All weights, payouts, stake bounds, and economy knobs are in `src/games/config.ts`. Tests assert per-game RTP bands (~90–97%) and the 75%/10-round beginner favor; changing config requires updating `__tests__/games.test.ts`.
- Wallet/ledger is a zustand factory `createSulitspinStore(storage, { now })` in `src/store/store.ts`. `src/store/index.ts` is the AsyncStorage singleton; tests build their own store with in-memory `StateStorage` and a fixed clock.
- Round lifecycle: `beginRound` debits the stake and stores a pending payout; `finishRound` credits it and is idempotent by txn id; `hydrateStore` → `settlePending` resolves an abandoned round on launch. Every game screen must call `useSettleOnUnmount(game)` and route timers through `useGameTimers` (`src/hooks.ts`) so leaving mid-round settles and no timer fires after unmount.
- Persistence is `sulitspin.v1` via `persist` with `skipHydration: true`; hydration is explicit in the root layout, not automatic.

## Conventions

- Money is integer whole pesos; the store rejects non-integer or non-positive amounts. Format with `peso`/`signedPeso`/`multiplierText` in `src/format.ts`. PH mobile is `^09\d{9}$` (`src/validation.ts`).
- Use house primitives from `src/components/ui.tsx` (`Screen`, `Card`, `Text`) and tokens from `src/theme.ts`; do not style raw RN `Text`.
- `noUncheckedIndexedAccess` is on, so indexed reads often need `!` (pattern used throughout) rather than casting.
- Reanimated 4 with `react-native-worklets/plugin` in `babel.config.js`. Keep the plugin; native `ios/`/`android/` folders are generated and gitignored.
- Jest only matches `__tests__/**/*.test.ts` (TSX tests are ignored). macOS `._*` resource forks are ignored by both jest and Metro.
- App is portrait-only, dark (`app.json`); design tokens assume that.

## Agent skills

### Issue tracker

GitHub Issues in `flloisee/mma_sulitspin`, via the `gh` CLI. Details: `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical roles using the default label strings. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` and `docs/adr/` when present; otherwise proceed without them. See `docs/agents/domain.md`.

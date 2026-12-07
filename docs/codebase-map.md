# SulitSpin Codebase Map & User Flow

Offline Expo / React Native peso arcade app. No backend or network calls in production; all state persists locally in AsyncStorage under key `sulitspin.v1`.

---

## 1. User Flow Diagram

```mermaid
flowchart TD
  Launch["App Launch (app/_layout.tsx)"] --> Hydrate["Load Inter & Space Grotesk fonts + hydrateStore()"]
  Hydrate --> Settle["settlePending(): resolve any abandoned round + mask hideBalance=true"]
  Settle --> Gate{"session exists? (Stack.Protected)"}

  Gate -- "No" --> Onboard["Onboarding (/onboarding)"]
  Onboard -->|"Valid 09XXXXXXXXX + 8+ char password + 18+ checked"| Register["register(): credit ₱100 welcome bonus + create Player"]
  Register --> Tabs["Main Tabs /(tabs)"]

  Gate -- "Yes" --> Tabs

  subgraph Tabs["Main Tab Shell (app/(tabs)/_layout.tsx)"]
    Lobby["Lobby (/(tabs)/index)"]
    Tables["Tables (/(tabs)/games)"]
    Wallet["Wallet (/(tabs)/wallet)"]
    Profile["Profile (/(tabs)/profile)"]
  end

  %% Lobby actions
  Lobby -->|"Claim daily streak"| DailyBonus["claimDailyBonus(): Day 1-7 (₱20-₱150)"]
  Lobby -->|"Cash in chip / BalancePill +"| Deposit["Deposit Sheet (/deposit)"]
  Lobby -->|"All tables link"| Tables
  Lobby -->|"History link"| Wallet
  Lobby -->|"Tap GameCard"| GameRoute

  %% Tables actions
  Tables -->|"Filter: All / Instant / High payout"| Tables
  Tables -->|"Tap GameCard"| GameRoute

  %% Wallet actions
  Wallet -->|"Toggle eye"| HideToggle["setHideBalance()"]
  Wallet -->|"Cash in button"| Deposit
  Wallet -->|"Cash out button"| Withdraw["Withdraw Sheet (/withdraw)"]

  %% Money sheets
  Deposit -->|"Select GCash/Maya/Bank + whole peso amount (420ms)"| Receipt["ReceiptView (refNo + new balance)"]
  Withdraw -->|"Select channel + amount <= balance (520ms)"| Receipt
  Receipt -->|"Done / Close"| Tabs

  %% Profile actions
  Profile -->|"Toggle Dark mode / Haptics / Hide balance"| Settings["Update store.settings"]
  Profile -->|"Long-press version (900ms) -> Confirm Reset"| Reset["resetDemo(): clear session, wallet, ledger"]
  Reset --> Onboard

  %% Game play flow
  GameRoute["Game Table (/game/wheel, slots, color, crash, coinflip)"] -->|"Adjust stake + pick color/side (if Color/CoinFlip)"| BetCheck{"beginRound()"}
  BetCheck -- "insufficient balance" --> ErrDep["Error banner + Cash in now"]
  ErrDep --> Deposit
  BetCheck -- "invalid-stake / busy" --> ErrStake["Error banner"]
  BetCheck -- "ok: stake debited, pending stored" --> RoundMode{"Game type"}

  RoundMode -- "Wheel / Slots / Color / CoinFlip" --> Anim["Outcome pre-computed -> spin/reel/dice/flip animation"]
  Anim --> Finish["finishRound(): credit payout, update stats & ledger"]

  RoundMode -- "Crash" --> Climb["60fps RAF curve climbs from 1.00x toward crashPoint"]
  Climb -->|"Tap Cash out before crash"| Finish
  Climb -->|"Reaches crashPoint first"| Bust["finishRound(id, 0): Crashed"]

  RoundMode -. "Navigate back or kill app mid-round" .-> Abandon["useSettleOnUnmount / next hydrateStore -> settlePending()"]

  Finish --> Banner["ResultBanner + LastRounds updated"]
  Bust --> Banner
  Banner -->|"payout >= stake * 10"| WinModal["WinOverlay (swipe down or tap to dismiss)"]
  Finish -->|"lifetimeWagered crosses VIP threshold"| VipToast["Global VipToast banner"]
```

---

## 2. Codebase Map

### App Routing & Screens (`app/`)

| File | Route | Responsibility |
| --- | --- | --- |
| [_layout.tsx](../app/_layout.tsx) | Root | Loads fonts, hydrates store, registers `__DEV__` notifications, hides splash, gates screens via `Stack.Protected` on `session`, mounts global [VipToast](../src/components/VipToast.tsx). |
| [index.tsx](../app/index.tsx) | `/` | Redirects to `/(tabs)` when `session` is present or `/onboarding` otherwise. |
| [onboarding.tsx](../app/onboarding.tsx) | `/onboarding` | Player registration form: validates PH mobile (`^09\d{9}$`), 8+ char password (UI-only check, not stored), 18+ checkbox; calls `register(mobile)` for ₱100 starter bonus. |
| [(tabs)/_layout.tsx](../app/(tabs)/_layout.tsx) | `/(tabs)` | 4-tab bar: Lobby (`index`), Tables (`games`), Wallet (`wallet`), Profile (`profile`). |
| [(tabs)/index.tsx](../app/(tabs)/index.tsx) | `/(tabs)` | Lobby: [BalancePill](../src/components/BalancePill.tsx), live `useJackpot()` pool + simulated recent wins ticker, 7-day daily streak claim card, 5 table cards, last 5 ledger entries. |
| [(tabs)/games.tsx](../app/(tabs)/games.tsx) | `/(tabs)/games` | Filterable table directory (`All tables`, `Instant`, `High payout`) rendering detailed [GameCard](../src/components/GameCard.tsx) items. |
| [(tabs)/wallet.tsx](../app/(tabs)/wallet.tsx) | `/(tabs)/wallet` | Balance vault card (mask toggle, session net, Cash in / Cash out), lifetime stats summary, day-grouped transaction ledger. |
| [(tabs)/profile.tsx](../app/(tabs)/profile.tsx) | `/(tabs)/profile` | Player identity & VIP tier progress (`Bronze` → `Diamond`), Dark mode / Haptics / Hide balance switches, hidden long-press (900ms) on version footer to trigger `resetDemo()`. |
| [deposit.tsx](../app/deposit.tsx) | `/deposit` | `formSheet` modal wrapping `<MoneySheet mode="deposit" />`. |
| [withdraw.tsx](../app/withdraw.tsx) | `/withdraw` | `formSheet` modal wrapping `<MoneySheet mode="withdraw" />`. |
| [game/wheel.tsx](../app/game/wheel.tsx) | `/game/wheel` | 16-slice SVG wheel with Reanimated peg-tick reactions & haptics; settles after 3.4s spin. |
| [game/slots.tsx](../app/game/slots.tsx) | `/game/slots` | 3-reel slot machine with staggered reel stops (760ms, 1180ms, 1600ms) and spring lock pulses. |
| [game/color.tsx](../app/game/color.tsx) | `/game/color` | 6-color Perya board + 3 animated dice; player picks 1 color, settles after 980ms roll. |
| [game/crash.tsx](../app/game/crash.tsx) | `/game/crash` | Live SVG curve driven by `requestAnimationFrame`; manual cash-out before `crashPoint` or automatic bust with shake animation. |
| [game/coinflip.tsx](../app/game/coinflip.tsx) | `/game/coinflip` | Heads/tails selector + 3D `rotateY` coin arc animation (`assets/coin-heads.png`, `assets/coin-tails.png`). |

---

### State & Ledger (`src/store/`)

| File | Purpose |
| --- | --- |
| [store.ts](../src/store/store.ts) | Zustand factory `createSulitspinStore(storage, { now })` persisted to `sulitspin.v1` with `skipHydration: true`. Enforces whole-peso integers, ledger cap (`200`), single `pending` round lock, idempotent `finishRound(id)`, `settlePending()` on startup/unmount, and forced `hideBalance: true` on rehydrate. |
| [index.ts](../src/store/index.ts) | Exports AsyncStorage singleton `useStore`, `hydrateStore`, and store TypeScript types. |

---

### Pure Game Logic & Economy (`src/games/`)

All evaluators accept `rng: () => number` and optional `bestChance` (driven by `beginnerBestChance`: 75% win/top-outcome bias for the first 10 `roundsPlayed`).

| File | Exports & Rules |
| --- | --- |
| [config.ts](../src/games/config.ts) | `GAME_CONFIG` (bounds & copy), `WHEEL_SEGMENTS` (16 slices, max 50x), `SLOT_SYMBOLS` (5 symbols, max 250x), `COLOR_OPTIONS` / `COLOR_PAYOUTS` (2x/3x/4x), `CRASH_*` constants (4% instant crash, 50x cap, 1.15/s growth), `COINFLIP_*` (47% win, 2x), `WELCOME_BONUS` (₱100), `DAILY_BONUS`, `VIP_TIERS`, `JACKPOT_*`. |
| [rng.ts](../src/games/rng.ts) | `pickWeighted(items, rng)` weighted discrete sampler. |
| [wheel.ts](../src/games/wheel.ts) | `spinWheel(rng, bestChance)` → `{ index, multiplier }`. |
| [slots.ts](../src/games/slots.ts) | `spinSlots(rng, bestChance)` & `randomSlotSymbol(rng)` → 3-of-a-kind payout. |
| [color.ts](../src/games/color.ts) | `rollColors(pick, rng, bestChance)` & `rollColorDice(rng)` → 3 dice, match count payout. |
| [crash.ts](../src/games/crash.ts) | `sampleCrashPoint`, `multiplierAt(elapsedMs, crashPoint)`, `hasCrashed`. |
| [coinflip.ts](../src/games/coinflip.ts) | `flipCoin(pick, rng, bestChance)` → `{ side, win, multiplier }`. |

---

### UI Components (`src/components/`)

| Component | Purpose |
| --- | --- |
| [ui.tsx](../src/components/ui.tsx) | Core primitives: `Screen`, `Card`, `Text`, `Button`, `Chip`, `SectionHeader`, `PressableScale`. |
| [GameShell.tsx](../src/components/GameShell.tsx) | Shared table layout: back header, `BalancePill`, stage slot, error card (`Cash in now`), `BetStepper`, action button, `ResultBanner`, `LastRounds`, rules hint, and `overlay` slot. |
| [MoneySheet.tsx](../src/components/MoneySheet.tsx) | Shared deposit/withdraw sheet: channel picker (`GCash`, `Maya`, `Bank`), quick chips, validation, simulated latency, and animated `ReceiptView`. |
| [GameCard.tsx](../src/components/GameCard.tsx) | Featured mini-wheel card and compact/detailed table cards linking to `/game/{id}`. |
| [BalancePill.tsx](../src/components/BalancePill.tsx) | Header pill with pulse animation on credit, mask toggle, and `+` shortcut to `/deposit`. |
| [BetStepper.tsx](../src/components/BetStepper.tsx) | Stake adjuster (`-`, `+`, quick chips, `Max` / bounds enforcement). |
| [ResultBanner.tsx](../src/components/ResultBanner.tsx) | Animated post-round win/loss/crashed summary banner. |
| [LastRounds.tsx](../src/components/LastRounds.tsx) | Horizontal pill strip of the last 8 rounds for the active game. |
| [WinOverlay.tsx](../src/components/WinOverlay.tsx) | Celebration modal for big wins (`payout >= stake * 10`) with swipe-down gesture dismissal. |
| [VipToast.tsx](../src/components/VipToast.tsx) | Floating swipe-to-dismiss pill triggered when `lifetimeWagered` unlocks a new VIP tier. |
| [BrandMark.tsx](../src/components/BrandMark.tsx) | Custom SVG brand emblem. |

---

### Hooks, Domain Helpers, Tests & Tooling

| File | Purpose |
| --- | --- |
| [hooks.ts](../src/hooks.ts) | `useTheme`, `useJackpot`, `useSettleOnUnmount`, `useGameTimers`. |
| [bonus.ts](../src/bonus.ts) & [vip.ts](../src/vip.ts) | Daily streak progression (`nextBonusStreak`, `bonusAmount`) and VIP tier progress (`vipTier`). |
| [theme.ts](../src/theme.ts) & [motion.ts](../src/motion.ts) | Light/dark color ramps, typography scale, spacing/elevation, Reanimated curves/springs, `project`/`rubberband` worklets. |
| [format.ts](../src/format.ts), [labels.ts](../src/labels.ts), [time.ts](../src/time.ts), [validation.ts](../src/validation.ts), [haptics.ts](../src/haptics.ts) | Peso/multiplier/mobile formatting, ledger titles, local day grouping, PH mobile regex, gated Expo haptics. |
| [devNotifications.ts](../src/devNotifications.ts) & [notify.mjs](../scripts/notify.mjs) | `__DEV__`-only local notification menu & Wi-Fi long-poll server on port `8787` (`npm run notify`). |
| [generate-assets.py](../scripts/generate-assets.py) | Generates app icon and splash assets under `assets/`. |
| [__tests__/](../__tests__) | Jest unit suites (`games.test.ts`, `store.test.ts`, `devNotifications.test.ts`) covering RTP bands, beginner favor, wallet/round lifecycle, streaks, and dev notification helpers. |
| Root configs | [package.json](../package.json), [app.json](../app.json), [tsconfig.json](../tsconfig.json), [babel.config.js](../babel.config.js), [metro.config.js](../metro.config.js). |

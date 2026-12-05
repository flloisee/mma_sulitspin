# SulitSpin

SulitSpin is a fictional, fully offline casino demo built for the "Pang-Gamot" screenplay. It runs in **Expo Go** on a phone and uses **fake money only** — there is no real payment, KYC, account service, or network call anywhere in the app.

Play the Sulit Wheel, Sulit Slots, Perya Color, Crash, and Coin Flip. The demo includes a ₱100 welcome bonus, a fake GCash/Maya/bank wallet, a daily bonus streak, cosmetic VIP tiers, and a persisted ledger.

## Run

Requires Node 20+ and the Expo Go app on your phone.

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go. The app is portrait-only and local-only; the first launch shows onboarding.

## Checks

```bash
npm run typecheck
npm test
```

The automated seams are the pure game evaluators (`src/games/`) and the wallet store (`src/store/store.ts`), tested against in-memory storage.

## Reset the demo

In the app: **Profile → Reset demo data**. This clears the session, balance, ledger, and settings, then returns to onboarding.

To reset from the device instead, uninstall Expo Go's project data or reinstall the app. Nothing is stored outside AsyncStorage on the device.

## Demo rules

- All balances and transactions are fictional pesos.
- The 18+ checkbox is a prompt, not verification.
- No real deposit or withdrawal method exists.
- No audio, analytics, backend, or remote config.

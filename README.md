# SulitSpin

SulitSpin is an offline casino app that runs in Expo Go on a phone. It has no backend and makes no network calls.

Play the Sulit Wheel, Sulit Slots, Perya Color, Crash, and Coin Flip. The app includes a ₱100 welcome bonus, a GCash/Maya/bank wallet, a daily bonus streak, VIP tiers, and a persisted ledger.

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

## Reset data

In the app: **Profile → Reset data**. This clears the session, balance, ledger, and settings, then returns to onboarding.

To reset from the device instead, uninstall Expo Go's project data or reinstall the app. Nothing is stored outside AsyncStorage on the device.

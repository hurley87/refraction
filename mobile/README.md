# IRL Card Mobile App (Expo + React Native)

iOS and Android mobile companion app for **IRL**, built with Expo Router, Privy Embedded Wallets (`@privy-io/expo`), Privy Cards (`@privy-io/expo/cards`), and synced to the Supabase `players` table via the Next.js backend in this repository.

## Prerequisites

1. **Dependencies:** Run `yarn install` inside `mobile/`.
2. **Environment variables:** Copy `mobile/.env.example` to `mobile/.env` and replace the placeholder Privy credentials with your real Privy App ID and Mobile Client ID from the Privy Dashboard when ready to test live flows.
3. **iOS Simulator (local Xcode — no paid Apple Developer account needed):**
   - Xcode installed from the Mac App Store
   - CocoaPods installed (`brew install cocoapods` if `pod` is not on your PATH)
4. **Backend API running locally:** Start the Next.js web app at the repo root (`yarn dev` on `http://localhost:3000`).

## Run Locally on iOS Simulator

```bash
cd mobile
yarn install
npx expo run:ios
```

*(Note: Privy's React Native SDK relies on native modules and does not run in Expo Go. `npx expo run:ios` builds a local Expo Development Build for the iOS Simulator.)*

## Switch to EAS Cloud Builds Later (Physical iPhone / Android)

Once your Apple paid developer account is active:

```bash
cd mobile
npx eas build --profile development --platform ios
npx eas build --profile development --platform android
```

Then start the dev server with `yarn start` (`expo start --dev-client`).

## Sandbox KYC Testing Rules (Privy + Bridge)

- Default sandbox network: **Tempo Moderato** (`eip155:42431`) with `pathusd`.
- Never submit a real SSN or government ID in sandbox.
- Use fake SSNs (`111-11-1111` or `987-65-4321`), an adult DOB (18+), a valid non-NY address in a supported region, a real North American area code (not `555`), and a fresh Gmail `+alias` for each clean test.

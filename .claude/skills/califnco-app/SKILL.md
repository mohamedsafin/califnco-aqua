---
name: califnco-app
description: Build, extend, debug or review the Califnco water-purifier e-commerce project in this repo. It covers the Expo Android app (customer + dealer), the Next.js admin panel and API on Vercel, Firebase (Auth, Firestore, FCM), Razorpay test checkout, OSM maps, EmailJS/TextBee notifications, and the n8n daily Instagram/WhatsApp automation. Use it for any work in apps/mobile, apps/admin, packages/shared, firebase/, scripts/ or automation/, or when asked about the assignment, rubric, demo recording or submission.
---

# Califnco water purifier app: build guide

This is a 48-hour hiring assignment, graded on working flows, polish and whether the author understands the code.
The full plan is in `docs/IMPLEMENTATION_PLAN.md`. Read the sections relevant to the task before starting.
For the schema and security rules, read `references/data-model.md`. For the n8n pipeline, read `references/automation.md`.

## Prime directives
1. **A working demo path beats features.** Finish and verify one flow end-to-end before starting the next. Never leave a visible button that does nothing. Hide it instead.
2. **₹0 cost.** Firebase Spark only: no Cloud Functions and no Firebase Storage. Anything privileged runs as a Vercel API route in `apps/admin/app/api`.
3. **The server owns money and status.** Clients never send prices or totals and never write `orders`. The API recomputes everything from Firestore using `packages/shared/pricing.ts`.
4. **No secrets in git.** Keep `.env.example` files with placeholder names only. The Razorpay key secret, the Firebase service account, the EmailJS private key, the TextBee key and the Groq key live only in Vercel env, n8n credentials or a git-ignored `.env`. Only `EXPO_PUBLIC_*` values (Firebase web config, Razorpay `key_id`, API base URL) may ship in the app.
5. **Keep it explainable.** The author must defend this code in an interview. Prefer simple, readable patterns over clever ones. Add a short comment wherever something non-obvious happens, such as signature verification or why prices are computed on the server.

## Stack (do not swap without a reason recorded in docs/ALTERNATIVES.md)
| Layer | Choice |
|---|---|
| Mobile | Expo SDK (latest stable), TypeScript strict, expo-router, Zustand (+ AsyncStorage persist), Firebase JS SDK (Auth with `getReactNativePersistence`, Firestore), react-native-reanimated, react-native-webview, expo-notifications, expo-location, expo-image |
| Admin + API | Next.js App Router, TypeScript, Tailwind, shadcn/ui-style components, firebase (client, realtime) + firebase-admin (API), `razorpay` npm package |
| Data | Firestore. Shared types and enums in `packages/shared` |
| Images | Cloudinary (URLs with `f_auto,q_auto,w_800` transforms) |
| Maps | Leaflet + OSM tiles in a WebView, Nominatim reverse geocoding (send a descriptive User-Agent, max 1 req/s) |
| Payments | Razorpay Checkout.js in a WebView (test mode, `rzp_test_` key) |
| Notifications | FCM via firebase-admin, EmailJS REST (server-side, private key), TextBee REST |
| Automation | n8n + WAHA in Docker (`automation/docker-compose.yml`) |
| Build | EAS Build `development` profile for testing push, `preview` profile → APK for submission |

Check current package versions and APIs when you install them (`npx expo install` picks compatible versions). Don't rely on remembered version numbers.

## Project map (as built)
- `packages/shared/src`: `types.ts` (domain types and labels), `pricing.ts` (`priceCart`, `unitPriceFor`, `makeOrderId`, referral constants), `catalog.ts` (55 seed products plus `dealerPriceFor`). Imported as `@shared` in both apps (tsconfig paths; Metro `watchFolders` in `apps/mobile/metro.config.js`; Turbopack `root` in `apps/admin/next.config.ts`).
- `apps/admin/app/api`: `users/bootstrap` (creates the profile server-side: role, dealer pending, referral), `orders/create`, `orders/verify`, `admin/orders/[id]/status`, `admin/dealers/[uid]`, `admin/service/[id]`, `automation/next-product` and `automation/mark-posted` (`x-automation-secret` header), `health`.
- `apps/admin/lib`: `firebase-admin.ts`, `api-auth.ts` (`requireUser`/`requireAdmin`), `razorpay.ts` (`verifyPaymentSignature`), `notify.ts` (`sendPush`/`sendEmail`/`sendSms`/`notifyAll`), `http.ts` (`ok`/`fail`/`HttpError`).
- `apps/admin/app/(dashboard)`: overview, orders (+`[id]`), dealers, service, products. All use `useLiveQuery(memoizedQuery)`.
- `apps/mobile/src/app` holds Expo Router routes (`(auth)`, `(tabs)`, `product/[id]`, `checkout`, `order-success`, `order/[id]`, `service/book`, `dealer/bulk`, `pending`, `index` gate). Non-route code goes in `src/components`, `src/features/*`, `src/lib`, `src/stores`, `src/theme`. Never put non-route exports in `src/app`.
- `scripts/`: `npm test` (pricing + signature tests), `images`, `seed`, `set-admin`, `check-catalog`.
- `automation/`: `docker-compose.yml`, `workflow.json` (n8n; reads keys from `$env`), `README.md`.

## Version gotchas found while building
- Expo SDK 58 / RN 0.88 / React 19.3: type refs as `React.ComponentRef<typeof TextInput>`. Import `WebView` from `src/components/WebViewCompat.tsx`, never from `react-native-webview` directly: its class typings collapse props to `never`.
- react-native-gesture-handler v3 uses the hook API (`usePinchGesture`, `usePanGesture`, `useTapGesture`, `useSimultaneousGestures`, `useExclusiveGestures`). Events are flat (`e.scale`, `e.translationX`). Callbacks are `onUpdate`/`onDeactivate`.
- Cloudflare Workers AI `@cf/black-forest-labs/flux-1-schnell` accepts only `{prompt, steps}`. Sending `seed` returns error 5006 "unevaluated properties". The image is returned base64 in `result.image`.
- Vercel: the project is linked at the repo root (`.vercel/`), with rootDirectory `apps/admin`, Node 24.x and source files outside the root allowed (`packages/shared`). Anchor `.vercelignore` entries with `/`. An unanchored `automation` also drops `apps/admin/app/api/automation`.
- Vercel runtime cannot `require()` ESM-only `jose@6` (pulled in by firebase-admin → jwks-rsa), which gives ERR_REQUIRE_ESM. Fixed with `"overrides": {"jwks-rsa": {"jose": "^5.10.0"}}` in apps/admin/package.json. jwks-rsa only uses importJWK/exportSPKI. Don't remove it.
- OTA fixes: `cd apps/mobile && eas update --channel preview --environment preview --platform android --message "..." --non-interactive`. Without `--environment`, the EXPO_PUBLIC_* vars are missing from the bundle. runtimeVersion policy is appVersion (1.0.0), so native changes need a new `eas build -p android --profile preview`.
- Razorpay in the WebView: app links (upi://, intent://) are routed to Linking via onShouldStartLoadWithRequest, and UPI is hidden for rzp_test_ keys. Test payments use Indian test card 4386 2894 0766 0153 with any OTP (4111… is rejected as international).
- Firebase Auth's RN persistence: `getReactNativePersistence` types come through the tsconfig path override `@firebase/auth` → `dist/rn/index.rn.d.ts`.
- Next 16: route-handler `params` is a Promise (`{ params }: { params: Promise<{ id: string }> }`). The react-hooks lint rule forbids synchronous `setState` in effects.
- Firestore transactions: do **all reads before any writes**.
- Before using an Expo API you haven't used here yet, check the SDK 58 docs (`apps/mobile/AGENTS.md`).

## Conventions
- Screens in `app/` stay thin. Logic goes in `src/features/<feature>/` (hooks + service functions), primitives in `src/components/ui/`.
- One `api.ts` client attaches `Authorization: Bearer <Firebase ID token>`. Every API route verifies it with `adminAuth.verifyIdToken` and loads the role from Firestore (or the `admin` custom claim for admin routes).
- Validate API inputs with zod. Return `{ ok: true, data }` or `{ ok: false, error }` with the right HTTP status.
- Money is an **integer number of rupees** in Firestore. Convert to paise (`*100`) only at the Razorpay boundary. Display amounts with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.
- Order IDs look like `CF-YYMMDD-XXXX` (random base32). The same string is the Firestore doc id, the Razorpay `receipt` and the ID shown in app and admin. The demo depends on this.
- Timestamps use `serverTimestamp()`. Each status change appends `{status, at, by}` to `statusHistory`.
- Every screen handles loading (skeleton), empty (illustration + CTA) and error (retry) states.
- Theming: tokens in `src/theme`, light + dark, following the system with a manual toggle in Profile. Brand: aqua/teal primary, deep navy text, generous white space, rounded-2xl cards.
- Use fictional brand names only (for example "AquaPure", "HydroMax"). Never use real brands such as Kent or Aquaguard, in names or in images.

## Feature checklist (rubric-mapped)
**Customer**: register/login (email+password) · catalog of 55 products in 5 categories with search, filter and sort · product detail (gallery, pinch-zoom lightbox, specs, related) · cart · map address · Razorpay pay · success screen · order history + detail with status timeline (realtime) · service booking (type, date, slot, address) + my requests · profile (addresses, theme, referral code, logout) · push notifications.
**Dealer**: register as dealer → pending screen that listens to its user doc → auto-advances on approval · wholesale prices + "Wholesale" badge + min qty · bulk order table (steppers, sticky total) · same payment path with `isBulk: true` · order history.
**Admin (Vercel)**: admin-claim login guard · overview KPIs · realtime orders table (`onSnapshot`, new-row highlight + toast, no refresh) · order detail + status change → push to customer · dealers approve/reject → push + email · service desk (assign technician, change status) · products list.
**Bonus**: dark mode, lightbox, Reanimated list and add-to-cart animations, referral (code at signup gives a discount line computed on the server), WAHA WhatsApp Status.

## Critical implementation notes
- **Razorpay**: `POST /api/orders/create` → `razorpay.orders.create({amount, currency:'INR', receipt: orderId})` → write the order doc as `pending_payment`. The WebView HTML loads `https://checkout.razorpay.com/v1/checkout.js`. The `handler` and `modal.ondismiss` call `window.ReactNativeWebView.postMessage(JSON.stringify(...))`. `POST /api/orders/verify` computes `HMAC_SHA256(order_id + "|" + payment_id, key_secret)` and compares it with `crypto.timingSafeEqual`. Only after that does it mark the order `paid`. Verify is idempotent: an already-paid order returns ok.
- **Notifications** after payment use `Promise.allSettled([sendPush, sendEmail, sendSms])`. Log failures and never fail the payment response because a notification failed.
- **FCM**: on login, request permission, call `Notifications.getDevicePushTokenAsync()` (the native FCM token, which needs an EAS dev or standalone build with `google-services.json`; Expo Go cannot do this) and `arrayUnion` it into `users/{uid}.fcmTokens`. The server uses `messaging().sendEachForMulticast` and removes tokens that come back `registration-token-not-registered`. Create an Android notification channel named `orders` with high importance.
- **Maps WebView**: post `{lat, lng}` out when the marker moves. Reverse geocode in the app, debounced, falling back to editable manual text. Default the centre to Chennai (13.0827, 80.2707).
- **Realtime admin**: use `onSnapshot(query(collection(db,'orders'), orderBy('createdAt','desc'), limit(50)))`. Track known IDs so that only genuinely new docs flash or toast.
- **Firebase Auth in RN**: `initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })`, guarded against double init during fast refresh.
- **Firestore rules** live in `firebase/firestore.rules`. Deploy them and test them. Reading `references/data-model.md` before touching rules is mandatory.

## Verification before claiming anything works
- `scripts`: `npm test` (must print "11 tests passed" or more).
- `apps/admin`: `npx tsc --noEmit && npx eslint . && npx next build` (the build needs `NEXT_PUBLIC_FIREBASE_*` set; dummy values are fine for a compile check).
- `apps/mobile`: `npx tsc --noEmit`, `npx expo-doctor`, and `npx expo export --platform android --output-dir <scratch>` to prove Metro can bundle (including `@shared`).
- Smoke-test the API with curl or a script: create → verify using a fake signature (must be rejected) and a correctly computed test signature.
- Test on a real device with the dev build: the full checkout, then confirm the admin row appears without a refresh and that push, email and SMS arrive.
- If something could not be verified (no device, no keys), say so plainly. Do not claim it works.

## Demo recording (≤3:00, sync segment uncut)
Order: overview → customer login, catalog, zoom, dark mode → cart + map → Razorpay test pay → admin row appears + Firestore doc with the same ID (hold ~5s each) → push, email and SMS → dealer approve → wholesale → bulk order → history → n8n schedule + past automatic run → IG post (+ WA status).
Mirror the phone with scrcpy. Pre-create a pending dealer account before recording.

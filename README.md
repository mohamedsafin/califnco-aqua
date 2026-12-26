# Califnco Aqua: water purifier e-commerce

An Android app for **customers** and **dealers**, an **admin panel** on Vercel, and a **daily AI Instagram/WhatsApp post**, built entirely on free tiers.

| Part | Tech | Folder |
|---|---|---|
| Android app (customer + dealer) | Expo SDK 58 · React Native · TypeScript · Expo Router · Zustand · Reanimated | `apps/mobile` |
| Admin panel + backend API | Next.js 16 · Tailwind · firebase-admin · Razorpay | `apps/admin` |
| Shared types, pricing rules, 55-product catalog | TypeScript | `packages/shared` |
| Database / auth / push | Firebase Spark: Auth, Firestore, FCM | `firebase/` |
| Seed and admin scripts | tsx | `scripts/` |
| Daily social automation | n8n + WAHA (Docker), Groq, Cloudflare FLUX, Cloudinary, Instagram Graph API | `automation/` |

## Architecture
```
Android app ──(Firebase ID token)──► Vercel API (/api/*) ──► Firestore / Razorpay / FCM / EmailJS / TextBee
     │                                      ▲
     └──── live Firestore listeners ────────┼──── Admin panel (onSnapshot, no refresh)
                                            │
n8n (daily 9 AM) ── Groq caption ── FLUX image ── Cloudinary ── Instagram + WhatsApp Status
```
- **The server owns money.** The app sends only product IDs and quantities. `/api/orders/create` reprices everything from Firestore using `packages/shared/pricing.ts`, which also gives dealers their wholesale prices and minimum quantities, and applies the referral discount. Then it creates the Razorpay order.
- **Payments are verified.** `/api/orders/verify` checks Razorpay's HMAC-SHA256 signature before marking an order `paid`. It runs inside a Firestore transaction, so a retry can't double-count stock.
- **Real-time sync.** The admin orders table, the dealer approval screen and the customer's order tracking all use Firestore listeners.
- **Security rules** (`firebase/firestore.rules`): clients can never write orders, prices, roles or dealer status.

## Features
**Customer**: sign-up with referral code · 55-product catalog with search, category and sort · product page with pinch-zoom lightbox, specs and related items · cart · delivery pin on an OpenStreetMap map · Razorpay test checkout · push + email + SMS confirmation · live order tracking · service booking (installation, repair, filter change, AMC) · dark mode · refer & earn.
**Dealer**: separate registration → "under review" screen that unlocks itself on approval · wholesale prices on every product · bulk-order sheet with minimum quantities and savings · order history.
**Admin**: live orders with new-order toast and highlight · order detail with map and status timeline (each change notifies the customer) · dealer approve/reject · service desk kanban with technician assignment · products list · KPI overview.

## Getting started
See **[docs/SETUP.md](docs/SETUP.md)** for every install step and account. Short version:
```powershell
cd scripts; npm install; npm test            # logic tests (pricing + payment signature)
npm run images; npm run seed                 # AI product images -> Cloudinary -> Firestore
cd ..\apps\admin; npm install; npm run dev   # admin + API on http://localhost:3000
cd ..\mobile; npm install; npx expo start    # app
```

## Test accounts (fill in before submitting)
| Role | Email | Password |
|---|---|---|
| Customer | | |
| Dealer (approved) | | |
| Admin | | |

Razorpay test card: `4386 2894 0766 0153` (Indian Visa; 4111… is treated as international and rejected), any future expiry, any CVV. UPI: `success@razorpay`.

## Free-tier substitutions
See [docs/ALTERNATIVES.md](docs/ALTERNATIVES.md).

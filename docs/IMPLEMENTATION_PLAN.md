# Califnco Round 1 — Implementation Plan

Deadline: **48 hours from receipt**. Grading favours *working, polished* flows over feature count.
Every decision below optimises for: (1) the 3-minute demo recording, (2) the scoring rubric, (3) ₹0 cost.

---

## 1. What is being graded (and where the points are)

| Area | Pts | What wins it |
|---|---|---|
| Core functionality (Customer, Dealer, Admin) | 30 | Every flow in the demo script works end-to-end, no dead buttons |
| UI polish + realistic product imagery | 15 | Consistent design system, 55 clean white-background product images that match names |
| Code structure | 10 | Monorepo, typed shared models, thin screens, services layer, no secrets in git |
| Firebase (Auth, Firestore, FCM) | 8 | Real-time listeners, role-based rules, FCM push on order/status change |
| Razorpay test checkout | 5 | Server-created order + server-side signature verification |
| Maps / address | 4 | Pick a pin on an OSM map → reverse-geocoded address saved with order |
| Email + SMS | 3 | EmailJS + TextBee fire on order paid |
| Daily automation | 10 | n8n Schedule Trigger with a *past automatic run* visible in Executions |
| AI image in post | 8 | Image generated per product, hosted publicly, posted to Instagram |
| AI caption + hashtags | 7 | Groq LLM caption with hashtags |
| Bonus: WhatsApp Status (WAHA) | +10 | Same n8n workflow posts to Status |
| Bonus: polish | +5 | Dark mode, pinch-zoom lightbox, Reanimated animations, referral codes |

---

## 2. Architecture

```
┌────────────────────────┐        ┌───────────────────────────────────────┐
│ Android app (Expo/RN)  │        │ Admin panel + API  (Next.js on Vercel)│
│  • Customer & Dealer   │ HTTPS  │  /admin UI  (onSnapshot realtime)     │
│  • Firebase JS SDK     ├───────►│  /api/*  (firebase-admin, Razorpay,   │
│  • Leaflet map WebView │ ID tok │           FCM, EmailJS, TextBee)      │
│  • Razorpay WebView    │        └──────────────┬────────────────────────┘
└──────────┬─────────────┘                       │
           │ realtime reads / limited writes     │ privileged writes
           ▼                                     ▼
     ┌──────────────────────────────────────────────────┐
     │ Firebase (Spark): Auth · Firestore · FCM          │
     └──────────────────────────────────────────────────┘
                         ▲
                         │ reads products
┌────────────────────────┴───────────────────────────────┐
│ n8n (Docker, local)  Schedule 09:00 IST daily           │
│  pick product → Groq caption → AI image → Cloudinary →  │
│  Instagram Graph API publish → WAHA WhatsApp Status     │
└─────────────────────────────────────────────────────────┘
```

### Key decisions and why

| Decision | Choice | Reason |
|---|---|---|
| Mobile framework | **Expo (React Native, TypeScript, expo-router)** | Node is installed and Flutter/Android SDK are not. EAS cloud builds produce the APK without a local SDK |
| Backend logic | **Vercel serverless routes inside the admin Next.js app** | Cloud Functions need the paid Blaze plan. Vercel Hobby is free and the admin must be on Vercel anyway |
| Payments in app | **Razorpay Checkout.js inside a WebView** | No native module or config-plugin fights. Test mode works the same way. Server verifies the HMAC signature |
| Maps | **Leaflet + OpenStreetMap tiles in a WebView, Nominatim reverse geocode** (MapTiler key optional) | `react-native-maps` on Android needs a Google key, which needs a credit card |
| Push | **expo-notifications → native FCM device token → firebase-admin `messaging().send()`** from Vercel | Real FCM (rubric says FCM), no Expo push service in between |
| Images | AI-generated (FLUX via Pollinations or Cloudflare Workers AI) → **Cloudinary** | Firebase Storage needs Blaze. Generated images can be made to match each product name exactly |
| Prices | **Computed on the server only** | The client never sends the amount, so a tampered app can't pay ₹1 |
| Automation host | **n8n in Docker Desktop** (fallback: GitHub Actions cron) | The rubric explicitly wants to see "n8n schedule trigger + past scheduled run" |

---

## 3. Repository layout

```
d:\mobile
├── apps/
│   ├── mobile/                 Expo app (customer + dealer)
│   │   ├── app/                expo-router routes
│   │   │   ├── (auth)/         login, register (customer | dealer), pending-approval
│   │   │   ├── (tabs)/         home, catalog, cart, orders, profile
│   │   │   ├── product/[id].tsx
│   │   │   ├── checkout/       address (map), payment, success
│   │   │   ├── service/        book, list
│   │   │   └── dealer/         bulk-order
│   │   └── src/
│   │       ├── components/     ui primitives + ProductCard, PriceTag, Lightbox…
│   │       ├── features/       cart, auth, orders, service, referral (hooks + logic)
│   │       ├── lib/            firebase.ts, api.ts (fetch w/ ID token), notifications.ts
│   │       └── theme/          tokens, light/dark
│   └── admin/                  Next.js (App Router) — UI + /api routes, deployed to Vercel
│       ├── app/(dashboard)/    orders, orders/[id], dealers, service, products, overview
│       ├── app/api/            orders/create, orders/verify, admin/*, notify/*
│       └── lib/                firebase-admin.ts, firebase-client.ts, razorpay.ts, notify/*
├── packages/shared/            TS types, enums, pricing.ts (pure fn used by API), product catalog JSON
├── firebase/                   firestore.rules, firestore.indexes.json, firebase.json
├── scripts/                    seed-products.ts, generate-images.ts, set-admin.ts
├── automation/                 docker-compose.yml (n8n + WAHA), workflow.json export, README
└── docs/                       this plan, demo script, ALTERNATIVES.md (tool substitutions + reasons)
```

---

## 4. Data model (Firestore)

| Collection | Key fields |
|---|---|
| `users/{uid}` | `role: customer\|dealer\|admin`, `dealerStatus: pending\|approved\|rejected`, name, phone, email, `businessName`, `gstin`, `fcmTokens[]`, `referralCode`, `referredBy`, `walletCredit`, addresses[] |
| `products/{id}` | name, slug, category (`purifier\|dispenser\|pump\|filter\|spare`), description, specs{}, `mrp`, `price` (retail), `dealerPrice`, `minDealerQty`, stock, images[], rating, featured, `postedToSocialAt` |
| `orders/{orderId}` | `orderId` (human-readable `CF-YYMMDD-XXXX`, also the doc id), uid, role, items[{productId,name,qty,unitPrice,image}], subtotal, discount, total, address{line, lat, lng}, status (`pending_payment → paid → confirmed → shipped → delivered` / `cancelled`), razorpay{orderId, paymentId}, `isBulk`, createdAt, updatedAt, statusHistory[] |
| `serviceRequests/{id}` | uid, productId, type (`installation\|repair\|filter_change\|amc`), preferredDate, slot, address, notes, status (`open → assigned → completed`), technician, createdAt |
| `referrals/{id}` | referrerUid, refereeUid, reward, createdAt |
| `socialPosts/{id}` | productId, caption, imageUrl, igMediaId, waStatus, postedAt (written by n8n) |

Full rules are in the skill reference. In short: clients can **read** products, read their **own** orders and requests, and **create** service requests. Orders are created or changed **only by the API** (Admin SDK). The admin UI reads everything through a custom claim `admin: true`.

---

## 5. Critical flows

### 5.1 Customer checkout (the demo centrepiece)
1. Cart (Zustand store persisted to AsyncStorage) → **Address**: Leaflet map, "use my location" (expo-location), drag the pin, Nominatim reverse geocode, editable text.
2. App → `POST /api/orders/create` with an ID token, `{items:[{productId, qty}], address, referralCode?}`.
   The server loads the products, applies retail or dealer pricing **by the role in Firestore**, creates the Razorpay order (`amount` in paise) and writes `orders/{CF-…}` with `status: pending_payment`.
3. App opens a WebView with Checkout.js using `key_id` and the Razorpay `order_id`. The test card is `4111 1111 1111 1111`, any future expiry and any CVV. Use the test OTP, or pay with UPI `success@razorpay`.
4. The handler posts `{razorpay_payment_id, razorpay_order_id, razorpay_signature}` → `POST /api/orders/verify`. The server checks the HMAC-SHA256, sets `status: paid`, then fires these **in parallel, without blocking each other**: FCM push, EmailJS email, TextBee SMS.
5. The success screen shows the **same order ID**. The admin orders table (`onSnapshot`) shows the new row with a highlight animation and a toast within about a second.

### 5.2 Dealer
- Register as Dealer (business name, GSTIN optional, phone) → `role: dealer, dealerStatus: pending` → "Awaiting approval" screen that listens to its own user doc and **moves on by itself** when the dealer is approved.
- Admin → Dealers → Approve. The API sets the status and sends the dealer an FCM push and an email.
- The dealer sees the same catalog with a **Wholesale** badge, `dealerPrice` and the minimum quantity. The **Bulk order** screen is a table of products with quantity steppers (defaulting to `minDealerQty`) and a sticky total. It goes through the same create/verify path with `isBulk: true`.

### 5.3 Admin panel (Vercel)
- Email/password login. Middleware plus a client guard check the `admin` custom claim, which `scripts/set-admin.ts` sets.
- Overview KPIs (today's orders, revenue, pending dealers, open tickets).
- Orders: a realtime table with filters, a status dropdown (each change sends a push to the customer) and a detail drawer with the map pin.
- Dealers: pending, approved and rejected tabs with Approve/Reject buttons.
- Service desk: a kanban or table with open, assigned and completed requests, and technician assignment.
- Products: a read-only list, with edit if time allows.

### 5.4 Automation (n8n)
`Schedule Trigger (daily 09:00 Asia/Kolkata)` → `HTTP: Firestore REST — products where postedToSocialAt is oldest` (or a Google Sheet queue) → `Groq chat completion` (caption + 15–20 hashtags in JSON) → `AI image` (Cloudflare Workers AI FLUX-1-schnell or Pollinations, with a prompt built from the product name and category, as a lifestyle shot) → `Cloudinary upload` (public JPEG URL) → `IG Graph: POST /{ig-user-id}/media` → wait/poll `status_code=FINISHED` → `POST /{ig-user-id}/media_publish` → `WAHA: send image to status@broadcast` (bonus) → `Firestore: write socialPosts + update postedToSocialAt` → error branch: email via EmailJS/Gmail.

Instagram prerequisites take the longest, so **start them in hour 0**:
an IG Professional (Business/Creator) account linked to a Facebook Page, a Meta developer app (Business type) with Instagram Graph API, your account added as an app role, the permissions `instagram_basic`, `instagram_content_publish`, `pages_show_list` and `pages_read_engagement`, and a long-lived token (60 days). Development mode needs no App Review for accounts that hold app roles.

**State your substitutions in `docs/ALTERNATIVES.md`** (the PDF asks for this). Free-tier facts change, so check each one when you sign up:
- Hugging Face Inference free credits are tiny (a few cents a month). Use Cloudflare Workers AI's free daily allocation or Pollinations instead.
- Docker Desktop isn't installed. Install it with WSL2, or as a fallback run n8n through `npx n8n` on a Node version n8n supports.

---

## 6. 48-hour schedule

| Hours | Work | Exit check |
|---|---|---|
| 0–2 | Create accounts: Firebase project, Razorpay test, Cloudinary, Vercel, Groq, Cloudflare, EmailJS, TextBee, Expo/EAS. **Start the Meta/IG setup.** Install Docker Desktop and scrcpy | All keys in a local `.env` (git-ignored) |
| 2–5 | Scaffold the monorepo, shared types, Firebase config, rules. Write the 55-product catalog JSON | `npm run typecheck` passes |
| 5–8 | Generate the product images, review each one by eye, upload to Cloudinary, seed Firestore | 55 products with good images in the console |
| 8–18 | Mobile: auth (customer/dealer), catalog with categories, search, filter, product detail with zoom, cart, map address, Razorpay WebView, success, order history, profile, dark mode | Full test payment works on the device |
| 18–24 | Admin plus API routes: create/verify, realtime orders, dealers, service desk; deploy to Vercel | Live URL and the order sync demo work |
| 24–28 | Dealer flow plus bulk order. Service booking in the app and the desk | Dealer demo works |
| 28–32 | FCM, EmailJS and TextBee wired to events. EAS dev build with FCM | Phone receives all three |
| 32–38 | n8n workflow plus WAHA. Run it manually once, then leave the schedule on | One automatic run appears in Executions |
| 38–43 | Polish: animations, empty/loading/error states, referral codes, skeletons, haptics, splash and icon | Fresh install runs clean |
| 43–46 | Write the README, ALTERNATIVES.md and architecture diagram. Build the release APK | APK link on Drive |
| 46–48 | Rehearse the recording 2–3 times, then record (≤3:00) | Drive link set to "anyone with link" |

> Set the n8n schedule running **at least a day before** you record if you can. The recording must show a run that fired by itself.

---

## 7. Demo recording script (target 2:40)

1. **0:00 Overview (10s)**: phone mirrored with scrcpy, admin panel and the Firestore console side by side.
2. **0:10 Customer (30s)**: log in, scroll the catalog, open a product, pinch-zoom the image, toggle dark mode.
3. **0:40 Map (15s)**: add to cart, then pick the address on the map.
4. **0:55 Pay (20s)**: pay with the Razorpay test card and show the success screen with the order ID.
5. **1:15 Sync (20s, no cuts)**: the order appears in admin without a refresh (hold 5s). Open the same doc ID in Firestore (hold 5s).
6. **1:35 Notifications (15s)**: show the push on the phone, the email inbox and the SMS.
7. **1:50 Dealer (35s)**: admin approves the dealer, the dealer logs in, wholesale prices show, place a bulk order, open order history.
8. **2:25 Automation (25s)**: n8n Schedule Trigger node, the Executions list with an automatic run, then the Instagram post (and WhatsApp Status).

Before recording: log in to all accounts, leave a pending dealer waiting, check the cart is empty and the IG post exists, and turn on Do-Not-Disturb except for the app.

---

## 8. Definition of done
- [ ] APK installs on a clean Android device, and the signup → order → history flow works
- [ ] The admin URL is live on Vercel, and non-admins are blocked
- [ ] Firestore rules are deployed, and a client cannot write `orders` or `price`
- [ ] No secrets in the repo (`.env.example` only). The Razorpay **secret** exists only in Vercel env vars
- [ ] 50+ products, every image matches its name, no garbled AI text or logos
- [ ] Push, email and SMS each arrive within 10s of payment
- [ ] n8n has at least one automatic run and the IG post is live
- [ ] The README has setup steps, the architecture, test credentials (customer, dealer, admin) and links
- [ ] Recording ≤ 3:00, the sync segment is uncut, and every Drive link is public

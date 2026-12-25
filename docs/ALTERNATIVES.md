# Tool substitutions and why

The assignment allows any zero-cost alternative when a suggested tool's free tier doesn't fit, as long as the reason is stated.

| Need | Suggested | Used | Reason |
|---|---|---|---|
| Backend logic (payments, notifications, admin actions) | Firebase (implied Cloud Functions) | **Next.js API routes on Vercel** (same project as the admin panel) | Cloud Functions require the paid Blaze plan. Vercel Hobby is free, and the admin panel has to be on Vercel anyway |
| AI image generation | Hugging Face Inference API | **Cloudflare Workers AI, FLUX-1-schnell** | HF's free monthly inference credits are very small now (a few images). Cloudflare's free daily allocation covers a daily post plus catalog generation with a comparable FLUX model |
| Product queue for automation | Google Sheets | **Firestore via our API** (`postedToSocialAt` ordering) | Products already live in Firestore. A second copy in Sheets would drift. The sort order makes a rotating queue |
| Maps | OpenStreetMap / MapTiler / Geoapify | **Leaflet + OpenStreetMap tiles** (MapTiler optional via key) + **Nominatim** reverse geocoding | No key or credit card needed. MapTiler can be switched on with `EXPO_PUBLIC_MAPTILER_KEY` |
| Payments in app | Razorpay | **Razorpay Checkout.js in a WebView** | Same test-mode flow as the native SDK, without a native module, and works with Expo builds |
| Push notifications | Firebase FCM | **FCM**: native device token via `expo-notifications`, sent with `firebase-admin` | Direct FCM, not the Expo push relay |
| Product images | Cloudinary or ImgBB | **Cloudinary** | Free tier plus on-the-fly transforms (`f_auto,q_auto,w_800`) for fast loading |
| Email / SMS | EmailJS / TextBee | **EmailJS REST** (server-side) / **TextBee** | As suggested |

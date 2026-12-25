# Setup guide: install tools and create accounts

Do these in order. Each step says **why** it's needed and how to check it worked.
Everything is free. None of the steps need a credit card.

---

## Part A: Software on your Windows PC

### A1. Node.js: already installed ✅ (v24)
Check: `node -v`

### A2. Command-line tools (one command)
Open PowerShell and run:
```powershell
npm install -g firebase-tools eas-cli vercel
```
Check: `firebase --version`, `eas --version` and `vercel --version` should each print a version.

| Tool | Used for |
|---|---|
| `firebase-tools` | deploying Firestore rules and indexes |
| `eas-cli` | building the Android APK in Expo's cloud (no Android SDK needed) |
| `vercel` | deploying the admin panel |

### A3. Docker Desktop (for n8n + WhatsApp automation)
1. Download it from https://www.docker.com/products/docker-desktop/ (Windows, AMD64).
2. Run the installer and keep **"Use WSL 2 instead of Hyper-V"** ticked.
3. Restart the PC when it asks.
4. Open Docker Desktop once, accept the terms and skip sign-in.
5. If it says WSL is missing, open PowerShell **as Administrator**, run `wsl --install`, then restart.

Check: `docker run hello-world` prints "Hello from Docker!"

### A4. scrcpy (mirrors your phone screen to the PC for the recording)
```powershell
winget install --exact Genymobile.scrcpy
```
Or download the zip from https://github.com/Genymobile/scrcpy/releases, extract it, and run `scrcpy.exe`. It includes `adb`.

On the phone, open **Settings → About phone** and tap **Build number** 7 times to unlock Developer options. Then go to **Developer options** and turn on **USB debugging**. Plug the phone in and run `scrcpy`.

### A5. Your Android phone
- Install the **Expo Go** app from the Play Store for quick UI testing.
- Push notifications need our own build ("development build"), which EAS builds in part C6.

### A6. A screen recorder
Use **OBS Studio** (https://obsproject.com) or the built-in **Win + Alt + R** (Xbox Game Bar).
OBS is better because it can show scrcpy, the browser admin panel and the Firestore console side by side.

---

## Part B: Accounts (do these first, especially B8 Instagram, which is the slowest)

Put every key you collect in a notepad for now. We'll put them in `.env` files in part C.

### B1. Firebase (database, login, push)
1. Go to https://console.firebase.google.com and choose **Add project**. Name it `califnco-aqua` and turn Analytics off.
2. **Build → Authentication → Get started → Email/Password → Enable**.
3. **Build → Firestore Database → Create database**. Pick location `asia-south1` (Mumbai) and start in **production mode**.
4. **Project settings (gear) → General → Your apps → Web app (`</>`)**. Name it `admin` and **copy the firebaseConfig** (apiKey, authDomain, projectId…).
5. On the same page, click **Add app → Android**. Package name: `com.califnco.aqua`. **Download `google-services.json`** and save it as `d:\mobile\apps\mobile\google-services.json`.
6. **Project settings → Service accounts → Generate new private key**. A JSON file downloads. **Keep it secret. Never commit it.** Save it as `d:\mobile\secrets\service-account.json` (that folder is git-ignored).
7. Check the plan is **Spark (free)**. Don't upgrade.

### B2. Razorpay (test payments)
1. Sign up at https://dashboard.razorpay.com/signup. You need no KYC for test mode.
2. Make sure the top-left toggle says **Test Mode**.
3. Go to **Account & Settings → API Keys → Generate Test Key**. Copy the **Key Id** (`rzp_test_…`) and the **Key Secret**.

### B3. Cloudinary (image hosting)
1. Sign up at https://cloudinary.com/users/register_free.
2. Copy the **Cloud name**, **API Key** and **API Secret** from the Dashboard.
3. Go to **Settings → Upload → Upload presets → Add**. Name it `califnco_unsigned` and set the signing mode to **Unsigned**. n8n uses this preset.

### B4. Vercel (hosting the admin panel)
1. Sign up at https://vercel.com/signup with GitHub.
2. Also create a GitHub account and an empty repo named `califnco-aqua` if you don't have one.

### B5. EmailJS (emails)
1. Sign up at https://www.emailjs.com.
2. **Email Services → Add → Gmail**, then connect your Gmail. Copy the **Service ID**.
3. **Email Templates → Create**. Subject: `{{subject}}`. Body: `{{{message_html}}}`. To: `{{to_email}}`. Copy the **Template ID**.
4. **Account → General**: copy the **Public Key**. On **Account → Security**, copy the **Private Key** and **tick "Allow EmailJS API for non-browser applications"**. Without that tick, our server cannot send.

### B6. TextBee (SMS through your own Android phone)
1. Sign up at https://textbee.dev and install the TextBee app on an Android phone with a SIM. A spare phone is best.
2. In the dashboard, **generate an API key** and register the device by scanning the QR code with the app.
3. Copy the **API key** and the **Device ID**.

### B7. AI services (for the Instagram automation)
- **Groq** (captions): https://console.groq.com → API Keys → Create. Copy the key.
- **Cloudflare Workers AI** (images): https://dash.cloudflare.com → sign up → **AI → Workers AI → Use REST API**. Create a token with the "Workers AI" template and copy the **Account ID** and **API token**.
  (We use this instead of Hugging Face because Hugging Face's free inference credits are very small now. The reason goes in ALTERNATIVES.md.)

### B8. Instagram + Meta (start now; it can take an hour)
1. Instagram app → Profile → ☰ → **Settings → Account type and tools → Switch to professional account → Business**.
2. Create a **Facebook Page** (for example "Califnco Aqua") from your Facebook account.
3. Instagram → **Settings → Accounts Center**: link Instagram with that Facebook Page.
4. Go to https://developers.facebook.com → **My Apps → Create App**. Choose use case **Other**, then type **Business**.
5. In the app, add the product **Instagram** ("API setup with Facebook login").
6. Open the **Graph API Explorer** (Tools menu). Select your app and click **Generate Access Token** with these permissions:
   `instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement, business_management`
7. Paste the token into the **Access Token Debugger** and click **Extend Access Token**. You get a 60-day token. Copy it.
8. In the Explorer, run `me/accounts?fields=name,instagram_business_account` and copy the **instagram_business_account id**.

### B9. Expo
Sign up at https://expo.dev/signup, then run `eas login` in PowerShell.

### B10. WhatsApp (bonus)
You need a **secondary** WhatsApp number on any phone. You'll link it by QR code in part D.

---

## Part C: Configure the project

### C1. Environment files
Copy each `.env.example` to `.env` or `.env.local` and fill in the values from part B:

| File | Contents |
|---|---|
| `apps/admin/.env.local` | Firebase web config, service account (base64), Razorpay key id **and secret**, EmailJS, TextBee, `AUTOMATION_SECRET` |
| `apps/mobile/.env` | Firebase web config and `EXPO_PUBLIC_API_URL`. Public values only, never a secret |
| `scripts/.env` | service-account path, Cloudinary, Cloudflare |
| `automation/.env` | API URL, `AUTOMATION_SECRET` (same value as admin), Groq, Cloudflare, Cloudinary preset, Instagram, WAHA |

To get the base64 service account for `FIREBASE_SERVICE_ACCOUNT_BASE64`, run this in PowerShell:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("d:\mobile\secrets\service-account.json")) | Set-Clipboard
```
For `AUTOMATION_SECRET`, any long random string works: `[guid]::NewGuid().ToString("N")`.

Check the core logic before going further:
```powershell
cd d:\mobile\scripts; npm install; npm test     # should print "11 tests passed"
```

### C2. Deploy the Firestore security rules
```powershell
cd d:\mobile
firebase login
firebase use --add        # pick califnco-aqua
firebase deploy --only firestore
```

### C3. Seed the 55 products and generate their images
```powershell
cd d:\mobile\scripts
npm install
npm run images      # generates AI images and uploads them to Cloudinary (~10 min)
npm run seed        # writes products into Firestore
```
Open `scripts/out/review.html` in a browser, look at every image, and regenerate any bad ones with `npm run images -- --only=<id>`.

### C4. Make yourself admin
Create the admin user in **Firebase console → Authentication → Users → Add user** (email + password). Then run:
```powershell
cd d:\mobile\scripts
npm run set-admin -- you@example.com
```

### C5. Admin panel: run locally, then deploy to Vercel
```powershell
cd d:\mobile\apps\admin
npm run dev            # http://localhost:3000, sign in with the admin user
```
To deploy, push the repo to GitHub, then in Vercel choose **Add New → Project → import the repo**:
- **Root Directory: `apps/admin`**. Keep "Include files outside the root directory" **enabled**, because the app imports `packages/shared`.
- **Environment Variables**: paste every line of `apps/admin/.env.local`.
- Deploy. Check `https://<your-app>.vercel.app/api/health`. Every `configured` value should be `true`.

### C6. Mobile app
```powershell
cd d:\mobile\apps\mobile
npx expo start                      # quick UI check in Expo Go (push won't work there)
eas init                            # once: links the app to your Expo account
eas env:push --environment development --path .env
eas env:push --environment preview --path .env
eas build -p android --profile development   # ~15 min in the cloud, gives an APK link
```
`.env` is git-ignored, so `eas env:push` is how EAS cloud builds get the `EXPO_PUBLIC_*` values. If that command isn't available in your eas-cli version, add the variables at **expo.dev → your project → Environment variables** (visibility "Plain text", environments *development* + *preview*).
Check `google-services.json` is in `apps/mobile/` before building. It isn't a secret and is safe to commit.
Install the development APK on the phone, then run `npx expo start --dev-client` and open the app. Push notifications work in this build.
For the final submission APK, run `eas build -p android --profile preview`. It's standalone and needs no dev server.

> EAS uploads your **git** repository, so commit your work first. Uncommitted files are not included.

---

## Part D: Automation
```powershell
cd d:\mobile\automation
copy .env.example .env     # fill it in
docker compose up -d
```
- n8n: http://localhost:5678. Create the owner account, then **Workflows → Import from file → `workflow.json`**. The keys come from `.env`, so there are no credentials to fill in.
- Click **Execute workflow** once to test, then switch it to **Active**.
- WAHA: http://localhost:3000/dashboard (user `admin`). Start session `default` and scan the QR with the secondary WhatsApp.
- In Windows power settings, set **sleep = Never** while plugged in, so the 9 AM run fires.

Full details are in `automation/README.md`.

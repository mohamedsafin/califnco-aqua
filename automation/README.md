# Daily AI product post: n8n workflow

Once a day at **9:00 AM IST**, with no manual input, the workflow:

1. **Schedule Trigger** fires.
2. **Get next product**: our API returns the product posted least recently (never-posted products go first).
3. **Groq (Llama)**: writes a caption, 15–20 hashtags and an image prompt as JSON.
4. **Build caption**: formats the final Instagram caption with name, price, call to action and hashtags.
5. **AI image (FLUX-1-schnell on Cloudflare Workers AI)**: makes a new lifestyle photo of the product.
6. **Cloudinary**: hosts the image publicly. Instagram needs a public JPEG URL.
7. **Instagram Graph API**: creates the media container, waits 20s, then publishes.
8. **WAHA**: posts the same image and caption to WhatsApp Status (bonus). It falls back to a text status if the image endpoint isn't supported.
9. **Mark as posted**: saves `socialPosts/{id}` in Firestore and moves the product to the back of the queue.

## Setup
```powershell
cd d:\mobile\automation
copy .env.example .env      # fill in every value
docker compose up -d
```
1. Open http://localhost:5678 and create the owner account.
2. **Workflows → Import from file →** `workflow.json`.
3. Click **Execute workflow** once to test. Check that each node turns green and the post appears on Instagram.
4. Toggle the workflow **Active**. Executions that come from the schedule are marked as *trigger* runs, not *manual*. The demo needs one of those.
5. WAHA: open http://localhost:3000/dashboard (user `admin`, password from `.env`), start session `default` and scan the QR code with the **secondary** WhatsApp number.

All keys come from `.env` through `$env.*`, so nothing secret is saved in `workflow.json`.
After changing `.env`, run `docker compose up -d` again to apply it.

## Tool substitutions
| Suggested | Used | Why |
|---|---|---|
| Hugging Face Inference (image) | Cloudflare Workers AI FLUX-1-schnell | HF's monthly free credits now cover only a handful of images. Cloudflare's free daily allocation covers a daily post easily, with the same FLUX model family |
| Google Sheets (queue) | Firestore through our API | The product data already lives in Firestore. Sorting on `postedToSocialAt` is a rotating queue without a second copy of the data |

## Notes
- The long-lived Instagram token lasts **60 days**. Refresh it before it expires.
- The PC must be awake at 9 AM. Set Windows power settings to *Sleep: Never* while plugged in.

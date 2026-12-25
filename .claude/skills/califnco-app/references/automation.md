# Daily social automation (n8n + WAHA)

## Goal (25 pts + 10 bonus)
Once a day, with no manual input, pick one product, generate an AI image and an AI caption with hashtags, post them to Instagram, and also post them to WhatsApp Status. The recording must show the Schedule Trigger, a **past automatic execution** and the live post.

## docker-compose (`automation/docker-compose.yml`)
- `n8n` (image `docker.n8n.io/n8nio/n8n`), port 5678, volume for `/home/node/.n8n`, env `GENERIC_TIMEZONE=Asia/Kolkata`, `TZ=Asia/Kolkata`.
- `waha` (image `devlikeapro/waha`), port 3000, volume for sessions, API key env set. Pair it by QR scan using a **secondary** WhatsApp number.
- Before relying on the WAHA Status endpoints and media support, check which engine and tier (Core vs Plus) supports them. If image status needs Plus, post a text status that includes the image link, or use a supported engine, and record the choice in ALTERNATIVES.md.

The machine must be awake at trigger time. Keep the laptop on with sleep disabled, or schedule the trigger for a time it is reliably on.
Fallback if Docker is impossible: a GitHub Actions `schedule:` cron that runs a Node script doing the same steps. Mention it in ALTERNATIVES.md. The rubric wording favours n8n, so prefer n8n.

## Workflow nodes
1. **Schedule Trigger**: every day at 09:00.
2. **Pick product**: an HTTP Request to the Firestore REST API (`runQuery` ordered by `postedToSocialAt` ascending, limit 1), using a service-account credential. Alternative: a Google Sheets queue (row = product, `posted` column).
3. **Groq caption**: an HTTP Request to `https://api.groq.com/openai/v1/chat/completions` with a current Llama model and `response_format: {type:"json_object"}`. Ask for `{caption, hashtags[]}`: an engaging caption under 120 words, the price in ₹, a call to action, and 15–20 relevant hashtags (#WaterPurifier #ROWater #Chennai #PureWater …). The image prompt is built from product fields.
4. **AI image**: Cloudflare Workers AI `@cf/black-forest-labs/flux-1-schnell` (free daily allocation, returns base64) or Pollinations `https://image.pollinations.ai/prompt/{encoded}?width=1080&height=1080&nologo=true`. Use a lifestyle prompt: product in a modern Indian kitchen, natural light, photorealistic, no text. Hugging Face Inference is acceptable if its free credits allow.
5. **Cloudinary upload**: an unsigned preset or a signed upload. Instagram needs a **public JPEG URL** (use the `f_jpg` transform).
6. **IG create container**: `POST https://graph.facebook.com/{version}/{ig-user-id}/media` with `image_url`, `caption` (caption + hashtags) and `access_token`.
7. **Wait / poll**: GET `/{container-id}?fields=status_code` until it returns `FINISHED` (a Loop with Wait of about 5s, max 10 tries).
8. **IG publish**: `POST /{ig-user-id}/media_publish` with `creation_id`.
9. **WAHA status** (bonus): a WAHA status/image endpoint for session `default` with the Cloudinary URL and the caption.
10. **Record**: Firestore PATCH sets `products/{id}.postedToSocialAt` and creates `socialPosts/{autoId}`.
11. **Error Workflow**: on failure, send an email with the node name and error.

## Meta / Instagram setup (start in hour 0)
1. Convert the IG account to Professional (Business or Creator) and link it to a Facebook Page.
2. developers.facebook.com: create an app (Business), add the Instagram Graph API / "Instagram API with Facebook Login" product, and make sure your FB user has an app role.
3. Graph API Explorer: generate a user token with `instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement, business_management`. Exchange it for a long-lived token (60 days). Get the page, then `instagram_business_account.id`.
4. Store the token and IG user id as n8n credentials or variables, never in the exported workflow JSON. Clear credentials before committing `automation/workflow.json`.
Meta changes API versions and product names often. Check the current docs when setting this up.

## Demo
Show the Schedule Trigger node config, then the Executions list with a run marked as triggered by the schedule (not manual), then the Instagram profile post, then the WhatsApp Status on the secondary phone.

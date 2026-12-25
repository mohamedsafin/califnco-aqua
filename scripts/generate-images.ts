/**
 * Generates one studio product photo per catalog item and uploads it to Cloudinary.
 *
 *   npm run images                 # all products missing an image
 *   npm run images -- --only=pur-aquapure-elite-ro-uv-uf   # regenerate one (new seed)
 *   npm run images -- --force      # regenerate everything
 *
 * Drop your own JPG at out/images/<id>.jpg to skip generation for that product.
 * Output: out/images.json (id -> Cloudinary URL) and out/review.html to eyeball every image.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CATALOG } from '../packages/shared/src/catalog';
import { requireEnv } from './lib';

const OUT = 'out';
const IMG_DIR = `${OUT}/images`;
const MAP_FILE = `${OUT}/images.json`;
mkdirSync(IMG_DIR, { recursive: true });

const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--only='))?.split('=')[1];
const force = args.includes('--force');

const map: Record<string, string> = existsSync(MAP_FILE) ? JSON.parse(readFileSync(MAP_FILE, 'utf8')) : {};

function prompt(visual: string) {
  return `professional e-commerce product photograph of a ${visual}, centered, full product visible, pure white seamless background, soft studio lighting, subtle shadow, photorealistic, high detail, 4k, no text, no logo, no watermark, no people`;
}

// flux-1-schnell on Workers AI rejects a `seed` field (schema: prompt + steps only); output already varies per call.
async function generateCloudflare(p: string): Promise<Buffer> {
  const acct = requireEnv('CLOUDFLARE_ACCOUNT_ID');
  const token = requireEnv('CLOUDFLARE_API_TOKEN');
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${acct}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: p, steps: 8 }),
    },
  );
  const json: any = await res.json();
  if (!res.ok || !json?.result?.image) throw new Error(`Cloudflare AI failed: ${JSON.stringify(json).slice(0, 300)}`);
  return Buffer.from(json.result.image, 'base64');
}

async function generatePollinations(p: string, seed: number): Promise<Buffer> {
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(p)}?width=1024&height=1024&nologo=true&model=flux&seed=${seed}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Pollinations failed: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function generate(p: string, seed: number): Promise<Buffer> {
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) return generateCloudflare(p);
  return generatePollinations(p, seed);
}

async function uploadCloudinary(file: Buffer, publicId: string): Promise<string> {
  const cloud = requireEnv('CLOUDINARY_CLOUD_NAME');
  const key = requireEnv('CLOUDINARY_API_KEY');
  const secret = requireEnv('CLOUDINARY_API_SECRET');
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const params: Record<string, string> = { folder: 'califnco/products', overwrite: 'true', public_id: publicId, timestamp };
  // Signature = sha1 of alphabetically sorted params joined with & plus the API secret.
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&') + secret;
  const signature = createHash('sha1').update(toSign).digest('hex');

  const form = new FormData();
  form.append('file', `data:image/jpeg;base64,${file.toString('base64')}`);
  for (const [k, v] of Object.entries(params)) form.append(k, v);
  form.append('api_key', key);
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form });
  const json: any = await res.json();
  if (!res.ok) throw new Error(`Cloudinary upload failed: ${JSON.stringify(json)}`);
  return json.secure_url as string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const targets = CATALOG.filter((p) => (only ? p.id === only : force || !map[p.id]));
  console.log(`Generating ${targets.length} image(s)…`);

  for (const [i, p] of targets.entries()) {
    const local = `${IMG_DIR}/${p.id}.jpg`;
    try {
      let buf: Buffer;
      if (existsSync(local) && !only && !force) {
        buf = readFileSync(local);
        console.log(`[${i + 1}/${targets.length}] ${p.id}: using local file`);
      } else {
        const seed = only ? Math.floor(Math.random() * 1e6) : 42;
        buf = await generate(prompt(p.visual), seed);
        writeFileSync(local, buf);
        console.log(`[${i + 1}/${targets.length}] ${p.id}: generated`);
      }
      map[p.id] = await uploadCloudinary(buf, p.id);
      writeFileSync(MAP_FILE, JSON.stringify(map, null, 2));
    } catch (e) {
      console.error(`  ✗ ${p.id}: ${(e as Error).message}`);
      await sleep(5000);
    }
    await sleep(1500); // be polite to free APIs
  }

  const cards = CATALOG.map(
    (p) => `<figure><img src="${map[p.id] ?? ''}" loading="lazy"/><figcaption><b>${p.name}</b><br/><code>${p.id}</code></figcaption></figure>`,
  ).join('\n');
  writeFileSync(
    `${OUT}/review.html`,
    `<!doctype html><meta charset="utf-8"><title>Image review</title><style>body{font-family:sans-serif;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;padding:16px}img{width:100%;aspect-ratio:1;object-fit:contain;background:#f4f4f4;border-radius:8px}figure{margin:0}code{font-size:11px;color:#666}</style>${cards}`,
  );
  const missing = CATALOG.filter((p) => !map[p.id]).map((p) => p.id);
  console.log(`Done. ${CATALOG.length - missing.length}/${CATALOG.length} have images. Review: scripts/out/review.html`);
  if (missing.length) console.log('Missing:', missing.join(', '));
}

main();

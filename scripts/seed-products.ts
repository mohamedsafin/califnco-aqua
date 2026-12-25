/**
 * Writes the 55-product catalog to Firestore `products/{id}`.
 * Uses out/images.json from generate-images.ts. Safe to re-run (merge).
 */
import { existsSync, readFileSync } from 'node:fs';
import { CATALOG, dealerPriceFor } from '../packages/shared/src/catalog';
import type { Product } from '../packages/shared/src/types';
import { admin, cloudinaryOptimized } from './lib';

const MAP_FILE = 'out/images.json';
const images: Record<string, string> = existsSync(MAP_FILE) ? JSON.parse(readFileSync(MAP_FILE, 'utf8')) : {};

// Deterministic pseudo-random so ratings don't change on every re-seed.
function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

async function main() {
  const { db } = admin();
  const batch = db.batch();
  let missing = 0;

  for (const entry of CATALOG) {
    const { visual: _visual, ...rest } = entry;
    const url = images[entry.id];
    if (!url) missing++;
    const h = hash(entry.id);
    const product: Product = {
      ...rest,
      slug: entry.id,
      dealerPrice: dealerPriceFor(entry.price),
      stock: 20 + (h % 180),
      rating: Math.round((3.9 + (h % 11) / 10) * 10) / 10, // 3.9 – 4.9
      reviewCount: 12 + (h % 480),
      images: url ? [cloudinaryOptimized(url)] : [],
    };
    batch.set(db.collection('products').doc(entry.id), { ...product, postedToSocialAt: null }, { merge: true });
  }

  await batch.commit();
  console.log(`Seeded ${CATALOG.length} products.${missing ? ` ⚠ ${missing} without images — run "npm run images" first.` : ''}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

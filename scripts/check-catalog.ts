// Sanity check for the catalog: counts per category, unique ids, sample dealer prices.
import { CATALOG, dealerPriceFor } from '../packages/shared/src/catalog';

const counts: Record<string, number> = {};
for (const p of CATALOG) counts[p.category] = (counts[p.category] ?? 0) + 1;
const ids = new Set(CATALOG.map((p) => p.id));
console.log({ total: CATALOG.length, unique: ids.size, counts, sampleDealer: [dealerPriceFor(18999), dealerPriceFor(129)] });
if (ids.size !== CATALOG.length) process.exit(1);

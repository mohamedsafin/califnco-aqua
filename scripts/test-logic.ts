/**
 * Offline tests for the money-critical logic (no Firebase or network needed):
 *   npm run test
 * - pricing: retail vs dealer, dealer minimum qty, referral discount + cap, bad input
 * - Razorpay signature verification: valid, tampered, wrong length
 */
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { CATALOG, dealerPriceFor } from '../packages/shared/src/catalog';
import { makeOrderId, priceCart, PricingError } from '../packages/shared/src/pricing';
import type { Product } from '../packages/shared/src/types';
import { verifyPaymentSignature } from '../apps/admin/lib/razorpay';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

const products: Record<string, Product> = Object.fromEntries(
  CATALOG.map((c) => [
    c.id,
    { ...c, slug: c.id, dealerPrice: dealerPriceFor(c.price), stock: 100, images: ['x'], rating: 4.5, reviewCount: 10 } as Product,
  ]),
);
const purifier = CATALOG.find((c) => c.category === 'purifier')!;
const filter = CATALOG.find((c) => c.category === 'filter')!;

console.log('pricing');
test('customer pays retail price', () => {
  const r = priceCart([{ productId: purifier.id, qty: 2 }], products, { role: 'customer' });
  assert.equal(r.subtotal, purifier.price * 2);
  assert.equal(r.total, r.subtotal);
});
test('approved dealer pays wholesale price', () => {
  const r = priceCart([{ productId: purifier.id, qty: 5 }], products, { role: 'dealer', dealerStatus: 'approved' });
  assert.equal(r.items[0].unitPrice, dealerPriceFor(purifier.price));
  assert.ok(r.items[0].unitPrice < purifier.price);
});
test('pending dealer pays retail price', () => {
  const r = priceCart([{ productId: purifier.id, qty: 1 }], products, { role: 'dealer', dealerStatus: 'pending' });
  assert.equal(r.items[0].unitPrice, purifier.price);
});
test('dealer below minimum quantity is rejected', () => {
  assert.throws(() => priceCart([{ productId: filter.id, qty: 3 }], products, { role: 'dealer', dealerStatus: 'approved' }), PricingError);
});
test('referral gives 10% off, capped at ₹500', () => {
  const small = priceCart([{ productId: filter.id, qty: 1 }], products, { role: 'customer' }, true);
  assert.equal(small.discount, Math.round(filter.price * 0.1));
  const big = priceCart([{ productId: purifier.id, qty: 3 }], products, { role: 'customer' }, true);
  assert.equal(big.discount, 500);
  assert.equal(big.total, big.subtotal - 500);
});
test('dealers never get the referral discount', () => {
  const r = priceCart([{ productId: purifier.id, qty: 5 }], products, { role: 'dealer', dealerStatus: 'approved' }, true);
  assert.equal(r.discount, 0);
});
test('unknown product, zero, fractional and empty carts are rejected', () => {
  assert.throws(() => priceCart([{ productId: 'nope', qty: 1 }], products, { role: 'customer' }), PricingError);
  assert.throws(() => priceCart([{ productId: purifier.id, qty: 0 }], products, { role: 'customer' }), PricingError);
  assert.throws(() => priceCart([{ productId: purifier.id, qty: 1.5 }], products, { role: 'customer' }), PricingError);
  assert.throws(() => priceCart([], products, { role: 'customer' }), PricingError);
});
test('order ids look like CF-YYMMDD-XXXX', () => {
  assert.match(makeOrderId(new Date(2026, 11, 24)), /^CF-261224-[A-Z2-9]{4}$/);
});

console.log('razorpay signature');
process.env.RAZORPAY_KEY_SECRET = 'test_secret_123';
const sign = (o: string, p: string) => createHmac('sha256', 'test_secret_123').update(`${o}|${p}`).digest('hex');
test('valid signature is accepted', () => {
  assert.equal(verifyPaymentSignature('order_ABC', 'pay_XYZ', sign('order_ABC', 'pay_XYZ')), true);
});
test('signature for a different payment is rejected', () => {
  assert.equal(verifyPaymentSignature('order_ABC', 'pay_OTHER', sign('order_ABC', 'pay_XYZ')), false);
});
test('garbage / empty signature is rejected', () => {
  assert.equal(verifyPaymentSignature('order_ABC', 'pay_XYZ', 'deadbeef'), false);
  assert.equal(verifyPaymentSignature('order_ABC', 'pay_XYZ', ''), false);
});

console.log(`\n${passed} tests passed`);

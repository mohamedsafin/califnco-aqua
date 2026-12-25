// Single source of truth for prices. The API runs this on the server; the app only uses it for display.
// The client never sends prices; the server recomputes everything from Firestore product docs.
import type { DealerStatus, OrderItem, Product, Role } from './types';

export const REFERRAL_DISCOUNT_PCT = 10;
export const REFERRAL_DISCOUNT_CAP = 500;
export const REFERRER_REWARD = 200;

export interface PricingUser {
  role: Role;
  dealerStatus?: DealerStatus;
}

export function isApprovedDealer(u: PricingUser | null | undefined): boolean {
  return !!u && u.role === 'dealer' && u.dealerStatus === 'approved';
}

export function unitPriceFor(product: Pick<Product, 'price' | 'dealerPrice'>, user: PricingUser | null | undefined): number {
  return isApprovedDealer(user) ? product.dealerPrice : product.price;
}

export interface CartLine {
  productId: string;
  qty: number;
}

export class PricingError extends Error {
  override name = 'PricingError';
}

export interface PricedOrder {
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
}

/**
 * Prices a cart.
 * @param lines what the user wants (product ids + quantities only)
 * @param products product docs loaded by the server, keyed by id
 * @param applyReferral true when this is the user's first order and they signed up with a valid code
 */
export function priceCart(
  lines: CartLine[],
  products: Record<string, Product>,
  user: PricingUser,
  applyReferral = false,
): PricedOrder {
  if (!lines.length) throw new PricingError('Cart is empty');
  const dealer = isApprovedDealer(user);

  const items: OrderItem[] = lines.map((line) => {
    const p = products[line.productId];
    if (!p) throw new PricingError(`Product ${line.productId} not found`);
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 1000) {
      throw new PricingError(`Invalid quantity for ${p.name}`);
    }
    if (dealer && line.qty < p.minDealerQty) {
      throw new PricingError(`${p.name}: minimum wholesale quantity is ${p.minDealerQty}`);
    }
    return {
      productId: p.id,
      name: p.name,
      image: p.images[0] ?? '',
      qty: line.qty,
      unitPrice: unitPriceFor(p, user),
    };
  });

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const discount = applyReferral && !dealer
    ? Math.min(Math.round((subtotal * REFERRAL_DISCOUNT_PCT) / 100), REFERRAL_DISCOUNT_CAP)
    : 0;

  return { items, subtotal, discount, total: subtotal - discount };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

/** Human-readable order id, e.g. CF-261224-7KQ2. Used as Firestore doc id and Razorpay receipt. */
export function makeOrderId(now = new Date()): string {
  const yy = String(now.getFullYear()).slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) rand += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `CF-${yy}${mm}${dd}-${rand}`;
}

export function makeReferralCode(name: string): string {
  const base = name.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4).padEnd(4, 'X');
  const n = Math.floor(1000 + Math.random() * 9000);
  return `${base}${n}`;
}

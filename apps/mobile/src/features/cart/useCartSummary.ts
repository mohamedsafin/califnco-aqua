// Display-only totals. The server recomputes the real amount at checkout with the same rules.
import { useMemo } from 'react';
import { REFERRAL_DISCOUNT_CAP, REFERRAL_DISCOUNT_PCT, unitPriceFor } from '@shared';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProducts } from '@/features/products/ProductsProvider';
import { useCart } from '@/stores/cart';

export function useCartSummary() {
  const lines = useCart((s) => s.lines);
  const { byId } = useProducts();
  const { profile, isApprovedDealer } = useAuth();

  return useMemo(() => {
    const rows = lines.filter((l) => byId[l.productId]).map((l) => ({ ...l, product: byId[l.productId] }));
    const subtotal = rows.reduce((s, r) => s + unitPriceFor(r.product, profile ?? null) * r.qty, 0);
    const referral = !!profile?.referredBy && !profile?.referralRedeemed && !isApprovedDealer;
    const discount = referral ? Math.min(Math.round((subtotal * REFERRAL_DISCOUNT_PCT) / 100), REFERRAL_DISCOUNT_CAP) : 0;
    const belowMin = isApprovedDealer ? rows.filter((r) => r.qty < r.product.minDealerQty) : [];
    return { rows, subtotal, discount, total: subtotal - discount, belowMin, units: rows.reduce((n, r) => n + r.qty, 0) };
  }, [lines, byId, profile, isApprovedDealer]);
}

import { View } from 'react-native';
import { formatINR, type Product } from '@shared';
import { useAuth } from '@/features/auth/AuthProvider';
import { discountPct } from '@/lib/format';
import { useTheme } from '@/theme';
import { Badge, Text } from './ui';

/** Shows the right price for the viewer: retail for customers, wholesale for approved dealers. */
export function PriceTag({ product, size = 'md' }: { product: Pick<Product, 'price' | 'mrp' | 'dealerPrice'>; size?: 'md' | 'lg' }) {
  const { colors } = useTheme();
  const { isApprovedDealer } = useAuth();
  const big = size === 'lg';

  if (isApprovedDealer) {
    return (
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
          <Text variant={big ? 'title' : 'h3'} color={colors.dealer}>
            {formatINR(product.dealerPrice)}
          </Text>
          <Text variant="caption" muted style={{ textDecorationLine: 'line-through' }}>
            {formatINR(product.price)}
          </Text>
        </View>
        {big ? <Badge label="Wholesale price" tone="dealer" /> : null}
      </View>
    );
  }

  const off = discountPct(product.mrp, product.price);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
      <Text variant={big ? 'title' : 'h3'}>{formatINR(product.price)}</Text>
      {off > 0 ? (
        <>
          <Text variant="caption" muted style={{ textDecorationLine: 'line-through' }}>
            {formatINR(product.mrp)}
          </Text>
          <Text variant="caption" color={colors.success} style={{ fontWeight: '700' }}>
            {off}% off
          </Text>
        </>
      ) : null}
    </View>
  );
}

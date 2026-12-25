import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { FlatList, Pressable, View } from 'react-native';
import Animated, { FadeOutLeft, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatINR, REFERRAL_DISCOUNT_PCT, unitPriceFor } from '@shared';
import { Badge, Button, Card, EmptyState, QtyStepper, Row, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCartSummary } from '@/features/cart/useCartSummary';
import { useCart } from '@/stores/cart';
import { radius, spacing, useTheme } from '@/theme';

export default function Cart() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { setQty, remove, clear } = useCart();
  const { profile, isApprovedDealer } = useAuth();
  const { rows, subtotal, discount, total, belowMin, units } = useCartSummary();

  if (!rows.length) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <EmptyState
          icon="cart-outline"
          title="Your cart is empty"
          subtitle={isApprovedDealer ? 'Use Bulk order to add many products quickly.' : 'Browse purifiers, filters and spares.'}
          action={<Button title={isApprovedDealer ? 'Start bulk order' : 'Start shopping'} variant={isApprovedDealer ? 'dealer' : 'primary'} onPress={() => router.push(isApprovedDealer ? '/dealer/bulk' : '/(tabs)/catalog')} style={{ marginTop: spacing.md, paddingHorizontal: 32 }} />}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top + spacing.sm }}>
      <Row style={{ paddingHorizontal: spacing.lg, justifyContent: 'space-between', marginBottom: spacing.md }}>
        <View>
          <Text variant="title">Cart</Text>
          <Text muted variant="caption">
            {units} items {isApprovedDealer ? '· wholesale pricing' : ''}
          </Text>
        </View>
        <Pressable onPress={clear} hitSlop={10}>
          <Text variant="label" color={colors.danger}>
            Clear
          </Text>
        </Pressable>
      </Row>

      <FlatList
        data={rows}
        keyExtractor={(r) => r.productId}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: 260 }}
        renderItem={({ item }) => {
          const price = unitPriceFor(item.product, profile ?? null);
          const short = isApprovedDealer && item.qty < item.product.minDealerQty;
          return (
            <Animated.View layout={LinearTransition} exiting={FadeOutLeft}>
              <Card style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.md }}>
                <Pressable onPress={() => router.push(`/product/${item.productId}`)} style={{ width: 80, height: 80, backgroundColor: colors.imageBg, borderRadius: radius.md, padding: 4 }}>
                  <Image source={item.product.images[0]} style={{ flex: 1 }} contentFit="contain" />
                </Pressable>
                <View style={{ flex: 1, gap: 4 }}>
                  <Row style={{ alignItems: 'flex-start', gap: spacing.sm }}>
                    <Text variant="label" numberOfLines={2} style={{ flex: 1 }}>
                      {item.product.name}
                    </Text>
                    <Pressable onPress={() => remove(item.productId)} hitSlop={10}>
                      <Ionicons name="trash-outline" size={18} color={colors.muted} />
                    </Pressable>
                  </Row>
                  <Text variant="caption" muted>
                    {formatINR(price)} each
                  </Text>
                  <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
                    <QtyStepper compact value={item.qty} min={1} onChange={(v) => setQty(item.productId, v)} />
                    <Text variant="h3">{formatINR(price * item.qty)}</Text>
                  </Row>
                  {short ? (
                    <Text variant="caption" color={colors.danger}>
                      Minimum {item.product.minDealerQty} units for wholesale
                    </Text>
                  ) : null}
                </View>
              </Card>
            </Animated.View>
          );
        }}
      />

      {/* Summary */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, gap: spacing.sm, borderTopWidth: 1, borderColor: colors.border, elevation: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text muted>Subtotal</Text>
          <Text>{formatINR(subtotal)}</Text>
        </Row>
        {discount > 0 ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Row style={{ gap: 6 }}>
              <Text color={colors.success}>Referral discount</Text>
              <Badge label={`${REFERRAL_DISCOUNT_PCT}% off`} tone="success" />
            </Row>
            <Text color={colors.success}>− {formatINR(discount)}</Text>
          </Row>
        ) : null}
        <Row style={{ justifyContent: 'space-between' }}>
          <Text muted>Delivery</Text>
          <Text color={colors.success}>FREE</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <Text variant="h3">Total</Text>
          <Text variant="h2">{formatINR(total)}</Text>
        </Row>
        <Button
          title={belowMin.length ? `Increase ${belowMin.length} item(s) to minimum qty` : 'Proceed to checkout'}
          variant={isApprovedDealer ? 'dealer' : 'primary'}
          icon="lock-closed"
          disabled={belowMin.length > 0}
          onPress={() => router.push('/checkout')}
          style={{ marginTop: spacing.sm }}
        />
      </View>
    </View>
  );
}

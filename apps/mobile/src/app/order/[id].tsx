import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { formatINR, ORDER_STATUS_LABELS, type OrderStatus } from '@shared';
import { OrderStatusPill } from '@/components/StatusPill';
import { Badge, Card, EmptyState, Row, Skeleton, Text } from '@/components/ui';
import { useOrder } from '@/features/orders/hooks';
import { fmtDate } from '@/lib/format';
import { radius, spacing, useTheme } from '@/theme';

const FLOW: OrderStatus[] = ['paid', 'confirmed', 'shipped', 'delivered'];
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  paid: 'card',
  confirmed: 'checkmark-done',
  shipped: 'car',
  delivered: 'home',
};

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data: o, loading } = useOrder(id);

  if (loading) return <Skeleton style={{ margin: spacing.lg, height: 400 }} />;
  if (!o) return <EmptyState icon="alert-circle-outline" title="Order not found" />;

  const reached = (s: OrderStatus) => o.statusHistory.some((h) => h.status === s);
  const when = (s: OrderStatus) => o.statusHistory.find((h) => h.status === s)?.at;

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl }}>
      <Card style={{ gap: spacing.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="h3" style={{ fontFamily: 'monospace' }}>
            {o.orderId}
          </Text>
          <OrderStatusPill status={o.status} />
        </Row>
        <Text variant="caption" muted>
          Placed {fmtDate(o.createdAt)}
        </Text>
        {o.isBulk ? <Badge label="Bulk / wholesale order" tone="dealer" /> : null}
      </Card>

      {/* Live tracking timeline */}
      {o.status !== 'cancelled' ? (
        <Card>
          <Text variant="h3" style={{ marginBottom: spacing.md }}>
            Tracking
          </Text>
          {FLOW.map((s, i) => {
            const done = reached(s);
            return (
              <Row key={s} style={{ alignItems: 'flex-start', gap: spacing.md }}>
                <View style={{ alignItems: 'center' }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: done ? colors.success : colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={ICONS[s]} size={16} color={done ? '#fff' : colors.muted} />
                  </View>
                  {i < FLOW.length - 1 ? <View style={{ width: 2, height: 28, backgroundColor: reached(FLOW[i + 1]) ? colors.success : colors.border }} /> : null}
                </View>
                <View style={{ paddingTop: 6 }}>
                  <Text variant="label" color={done ? colors.text : colors.muted}>
                    {ORDER_STATUS_LABELS[s]}
                  </Text>
                  {done ? (
                    <Text variant="caption" muted>
                      {fmtDate(when(s) as never)}
                    </Text>
                  ) : null}
                </View>
              </Row>
            );
          })}
        </Card>
      ) : null}

      <Card style={{ gap: spacing.md }}>
        <Text variant="h3">Items</Text>
        {o.items.map((i) => (
          <Row key={i.productId} style={{ gap: spacing.md }}>
            <View style={{ width: 56, height: 56, backgroundColor: colors.imageBg, borderRadius: radius.sm, padding: 3 }}>
              <Image source={i.image} style={{ flex: 1 }} contentFit="contain" />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="label" numberOfLines={2}>
                {i.name}
              </Text>
              <Text variant="caption" muted>
                {formatINR(i.unitPrice)} × {i.qty}
              </Text>
            </View>
            <Text variant="label">{formatINR(i.unitPrice * i.qty)}</Text>
          </Row>
        ))}
        <View style={{ height: 1, backgroundColor: colors.border }} />
        {o.discount ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Text color={colors.success}>Referral discount</Text>
            <Text color={colors.success}>− {formatINR(o.discount)}</Text>
          </Row>
        ) : null}
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="h3">Total paid</Text>
          <Text variant="h2">{formatINR(o.total)}</Text>
        </Row>
      </Card>

      <Card style={{ gap: 6 }}>
        <Row style={{ gap: 8 }}>
          <Ionicons name="location" size={18} color={colors.primary} />
          <Text variant="h3">Delivery address</Text>
        </Row>
        <Text muted>{o.address.line}</Text>
      </Card>
    </ScrollView>
  );
}

import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatINR, SERVICE_TYPE_LABELS } from '@shared';
import { OrderStatusPill, ServiceStatusPill } from '@/components/StatusPill';
import { Badge, Button, Card, EmptyState, Row, Skeleton, Text } from '@/components/ui';
import { useMyOrders, useMyServiceRequests } from '@/features/orders/hooks';
import { fmtDate } from '@/lib/format';
import { radius, spacing, useTheme } from '@/theme';

type Tab = 'orders' | 'service';

export default function Orders() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'service' ? 'service' : 'orders');
  useEffect(() => {
    if (params.tab === 'service' || params.tab === 'orders') setTab(params.tab);
  }, [params.tab]);
  const orders = useMyOrders();
  const service = useMyServiceRequests();

  return (
    <View style={{ flex: 1, paddingTop: insets.top + spacing.sm }}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md, marginBottom: spacing.md }}>
        <Text variant="title">My activity</Text>
        <View style={{ flexDirection: 'row', backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 4 }}>
          {(['orders', 'service'] as Tab[]).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, paddingVertical: 10, borderRadius: radius.sm, alignItems: 'center', backgroundColor: tab === t ? colors.card : 'transparent' }}>
              <Text variant="label" color={tab === t ? colors.text : colors.muted}>
                {t === 'orders' ? `Orders (${orders.data.length})` : `Service (${service.data.length})`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {tab === 'orders' ? (
        orders.loading ? (
          <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
            <Skeleton style={{ height: 110 }} />
            <Skeleton style={{ height: 110 }} />
          </View>
        ) : (
          <FlatList
            data={orders.data}
            keyExtractor={(o) => o.orderId}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl, flexGrow: 1 }}
            ListEmptyComponent={
              <EmptyState icon="receipt-outline" title="No orders yet" subtitle={orders.error ?? 'Your paid orders will appear here.'} action={<Button title="Browse products" onPress={() => router.push('/(tabs)/catalog')} style={{ paddingHorizontal: 32 }} />} />
            }
            renderItem={({ item: o, index }) => (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 50)}>
                <Pressable onPress={() => router.push(`/order/${o.orderId}`)}>
                  <Card style={{ gap: spacing.md }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <View>
                        <Text variant="label" style={{ fontFamily: 'monospace' }}>
                          {o.orderId}
                        </Text>
                        <Text variant="caption" muted>
                          {fmtDate(o.createdAt)}
                        </Text>
                      </View>
                      <OrderStatusPill status={o.status} />
                    </Row>
                    <Row style={{ gap: spacing.sm }}>
                      {o.items.slice(0, 4).map((i) => (
                        <View key={i.productId} style={{ width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.imageBg, padding: 3 }}>
                          <Image source={i.image} style={{ flex: 1 }} contentFit="contain" />
                        </View>
                      ))}
                      {o.items.length > 4 ? (
                        <Text muted variant="caption">
                          +{o.items.length - 4}
                        </Text>
                      ) : null}
                      <View style={{ flex: 1 }} />
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text variant="h3">{formatINR(o.total)}</Text>
                        {o.isBulk ? <Badge label="Bulk" tone="dealer" /> : null}
                      </View>
                    </Row>
                  </Card>
                </Pressable>
              </Animated.View>
            )}
          />
        )
      ) : (
        <FlatList
          data={service.data}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl, flexGrow: 1 }}
          ListHeaderComponent={<Button title="Book a new service" icon="add-circle-outline" variant="secondary" onPress={() => router.push('/service/book')} />}
          ListEmptyComponent={service.loading ? undefined : <EmptyState icon="construct-outline" title="No service requests" subtitle={service.error ?? 'Book installation, repair or filter change.'} />}
          renderItem={({ item: s }) => (
            <Card style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="h3">{SERVICE_TYPE_LABELS[s.type]}</Text>
                <ServiceStatusPill status={s.status} />
              </Row>
              {s.productName ? <Text muted>{s.productName}</Text> : null}
              <Row style={{ gap: 6 }}>
                <Ionicons name="calendar-outline" size={14} color={colors.muted} />
                <Text variant="caption" muted>
                  {s.preferredDate} · {s.slot}
                </Text>
              </Row>
              {s.technician ? (
                <Row style={{ gap: 6 }}>
                  <Ionicons name="person-outline" size={14} color={colors.primary} />
                  <Text variant="caption" color={colors.primary}>
                    Technician: {s.technician}
                  </Text>
                </Row>
              ) : null}
            </Card>
          )}
        />
      )}
    </View>
  );
}

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatINR } from '@shared';
import { Button, Card, Row, Text } from '@/components/ui';
import { useOrder } from '@/features/orders/hooks';
import { spacing, useTheme } from '@/theme';

export default function OrderSuccess() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data: order } = useOrder(id);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, padding: spacing.xl, justifyContent: 'center', gap: spacing.xl }}>
      <Animated.View entering={ZoomIn.springify().damping(12)} style={{ alignSelf: 'center' }}>
        <View style={{ width: 130, height: 130, borderRadius: 65, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="checkmark" size={60} color="#fff" />
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(250)} style={{ gap: spacing.sm }}>
        <Text variant="title" style={{ textAlign: 'center' }}>
          Payment successful!
        </Text>
        <Text muted style={{ textAlign: 'center' }}>
          Your order is confirmed. We&apos;ve sent you a notification, email and SMS.
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400)}>
        <Card style={{ gap: spacing.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text muted>Order ID</Text>
            <Text variant="h3" style={{ fontFamily: 'monospace' }}>
              {id}
            </Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text muted>Amount paid</Text>
            <Text variant="h3">{order ? formatINR(order.total) : '…'}</Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text muted>Payment ID</Text>
            <Text variant="caption">{order?.razorpay.paymentId ?? '…'}</Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text muted>Items</Text>
            <Text>{order ? order.items.reduce((n, i) => n + i.qty, 0) : '…'}</Text>
          </Row>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(550)} style={{ gap: spacing.md }}>
        <Button title="Track order" icon="navigate-outline" onPress={() => router.replace(`/order/${id}`)} />
        <Button title="Continue shopping" variant="secondary" onPress={() => router.replace('/(tabs)')} />
      </Animated.View>
    </SafeAreaView>
  );
}

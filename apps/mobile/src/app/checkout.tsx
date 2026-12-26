import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatINR, unitPriceFor } from '@shared';
import { MapPicker, type MapPickerHandle, type PickedAddress } from '@/components/MapPicker';
import { RazorpayCheckout } from '@/components/RazorpayCheckout';
import { Button, Card, Input, Row, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCartSummary } from '@/features/cart/useCartSummary';
import { useCheckout } from '@/features/orders/useCheckout';
import { useCart } from '@/stores/cart';
import { spacing, useTheme } from '@/theme';

export default function Checkout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, isApprovedDealer } = useAuth();
  const { rows, subtotal, discount, total } = useCartSummary();
  const clear = useCart((s) => s.clear);
  const map = useRef<MapPickerHandle>(null);
  const [address, setAddress] = useState<PickedAddress | null>(null);
  const [line, setLine] = useState('');
  const [flat, setFlat] = useState('');

  const checkout = useCheckout((orderId) => {
    clear();
    router.replace(`/order-success?id=${orderId}`);
  });

  function onPick(a: PickedAddress) {
    setAddress(a);
    setLine(a.line);
  }

  const fullLine = [flat.trim(), line.trim()].filter(Boolean).join(', ');
  const ready = !!address && fullLine.length >= 5 && rows.length > 0;

  function pay() {
    if (!address) return;
    checkout.start(
      rows.map((r) => ({ productId: r.productId, qty: r.qty })),
      { line: fullLine, city: address.city, pincode: address.pincode, lat: address.lat, lng: address.lng },
      isApprovedDealer,
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 160 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
        <View style={{ gap: spacing.sm }}>
          <Row style={{ gap: 8 }}>
            <Ionicons name="location" size={20} color={colors.primary} />
            <Text variant="h3">Delivery location</Text>
          </Row>
          <Text variant="caption" muted>
            Drag the pin or tap the map to set the exact delivery spot.
          </Text>
        </View>
        <MapPicker ref={map} onChange={onPick} />
        <Input label="Flat / house no., building" icon="home-outline" value={flat} onChangeText={setFlat} placeholder="e.g. 12B, Lotus Apartments" />
        <Input label="Address" icon="navigate-outline" value={line} onChangeText={setLine} placeholder="Pick on map to auto-fill" multiline />

        <Card style={{ gap: spacing.sm }}>
          <Text variant="h3">Order summary</Text>
          {rows.map((r) => (
            <Row key={r.productId} style={{ justifyContent: 'space-between', gap: spacing.md }}>
              <Text numberOfLines={1} style={{ flex: 1 }} muted>
                {r.product.name} × {r.qty}
              </Text>
              <Text>{formatINR(unitPriceFor(r.product, profile ?? null) * r.qty)}</Text>
            </Row>
          ))}
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Text muted>Subtotal</Text>
            <Text>{formatINR(subtotal)}</Text>
          </Row>
          {discount ? (
            <Row style={{ justifyContent: 'space-between' }}>
              <Text color={colors.success}>Referral discount</Text>
              <Text color={colors.success}>− {formatINR(discount)}</Text>
            </Row>
          ) : null}
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="h3">To pay</Text>
            <Text variant="h2">{formatINR(total)}</Text>
          </Row>
        </Card>

        <Card style={{ flexDirection: 'row', gap: spacing.md, backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
          <Ionicons name="information-circle" size={20} color={colors.primary} />
          <Text variant="caption" color={colors.primary} style={{ flex: 1 }}>
            Test mode: use card 4386 2894 0766 0153 (or 5267 3181 8797 5449), any future expiry, any CVV, any OTP.
          </Text>
        </Card>

        {checkout.error ? (
          <Card style={{ borderColor: colors.danger }}>
            <Text color={colors.danger}>{checkout.error}</Text>
          </Card>
        ) : null}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.lg, paddingBottom: insets.bottom + spacing.lg, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border }}>
        <Button
          title={checkout.stage === 'creating' ? 'Creating order…' : `Pay ${formatINR(total)}`}
          icon="shield-checkmark"
          variant={isApprovedDealer ? 'dealer' : 'primary'}
          disabled={!ready}
          loading={checkout.busy}
          onPress={pay}
        />
      </View>

      <RazorpayCheckout session={checkout.session} onSuccess={checkout.handleSuccess} onDismiss={checkout.handleDismiss} />

      <Modal transparent visible={checkout.stage === 'verifying'} animationType="fade">
        <View style={{ flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' }}>
          <Card style={{ alignItems: 'center', gap: spacing.md, padding: spacing.xl }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text variant="h3">Confirming payment…</Text>
            <Text variant="caption" muted>
              Verifying with Razorpay securely
            </Text>
          </Card>
        </View>
      </Modal>
    </View>
  );
}

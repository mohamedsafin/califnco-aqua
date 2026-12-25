// Service booking writes straight to Firestore (rules allow a user to create their own "open" request).
// The admin service desk picks it up in real time.
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SERVICE_TYPE_LABELS, type ServiceType, type Slot } from '@shared';
import { MapPicker, type PickedAddress } from '@/components/MapPicker';
import { Button, Chip, Input, Row, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProducts } from '@/features/products/ProductsProvider';
import { db } from '@/lib/firebase';
import { radius, spacing, useTheme } from '@/theme';

const TYPE_ICONS: Record<ServiceType, keyof typeof Ionicons.glyphMap> = {
  installation: 'hammer-outline',
  repair: 'build-outline',
  filter_change: 'funnel-outline',
  amc: 'shield-checkmark-outline',
};
const SLOTS: { key: Slot; label: string }[] = [
  { key: 'morning', label: '9 AM – 12 PM' },
  { key: 'afternoon', label: '12 – 4 PM' },
  { key: 'evening', label: '4 – 7 PM' },
];

function nextDays(n: number) {
  return Array.from({ length: n }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d;
  });
}
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function BookService() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ productId?: string }>();
  const { user, profile } = useAuth();
  const { products, byId } = useProducts();
  const [type, setType] = useState<ServiceType>(params.productId ? 'installation' : 'repair');
  const [productId, setProductId] = useState<string | undefined>(params.productId);
  const [date, setDate] = useState(iso(nextDays(1)[0]));
  const [slot, setSlot] = useState<Slot>('morning');
  const [address, setAddress] = useState<PickedAddress | null>(null);
  const [line, setLine] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const appliances = useMemo(() => products.filter((p) => p.category === 'purifier' || p.category === 'dispenser'), [products]);
  const days = useMemo(() => nextDays(7), []);

  async function submit() {
    if (!user || !profile || !address) return;
    setBusy(true);
    try {
      await addDoc(collection(db, 'serviceRequests'), {
        uid: user.uid,
        customerName: profile.name,
        phone: profile.phone,
        ...(productId ? { productId, productName: byId[productId]?.name ?? '' } : {}),
        type,
        preferredDate: date,
        slot,
        address: { line: line.trim() || address.line, lat: address.lat, lng: address.lng, city: address.city ?? null, pincode: address.pincode ?? null },
        notes: notes.trim(),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      Alert.alert('Booked! 🔧', `We'll assign a technician for ${date} (${slot}). You'll get a notification.`, [
        { text: 'OK', onPress: () => router.replace('/(tabs)/orders?tab=service') },
      ]);
    } catch (e) {
      Alert.alert('Could not book', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl, paddingBottom: 140 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
        <View style={{ gap: spacing.md }}>
          <Text variant="h3">What do you need?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((t) => {
              const active = type === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={{ width: '47.5%', padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1.5, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primarySoft : colors.card, gap: 8 }}
                >
                  <Ionicons name={TYPE_ICONS[t]} size={24} color={active ? colors.primary : colors.muted} />
                  <Text variant="label" color={active ? colors.primary : colors.text}>
                    {SERVICE_TYPE_LABELS[t]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.md }}>
          <Text variant="h3">Appliance (optional)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
            <Chip label="Not listed" active={!productId} onPress={() => setProductId(undefined)} />
            {appliances.map((p) => (
              <Chip key={p.id} label={p.name} active={productId === p.id} onPress={() => setProductId(p.id)} />
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: spacing.md }}>
          <Text variant="h3">Preferred date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
            {days.map((d) => {
              const key = iso(d);
              const active = date === key;
              return (
                <Pressable key={key} onPress={() => setDate(key)} style={{ width: 64, paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', backgroundColor: active ? colors.primary : colors.card, borderWidth: 1, borderColor: active ? colors.primary : colors.border }}>
                  <Text variant="caption" color={active ? colors.primaryText : colors.muted}>
                    {d.toLocaleDateString('en-IN', { weekday: 'short' })}
                  </Text>
                  <Text variant="h2" color={active ? colors.primaryText : colors.text}>
                    {d.getDate()}
                  </Text>
                  <Text variant="caption" color={active ? colors.primaryText : colors.muted}>
                    {d.toLocaleDateString('en-IN', { month: 'short' })}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Row style={{ gap: spacing.sm, flexWrap: 'wrap' }}>
            {SLOTS.map((s) => (
              <Chip key={s.key} label={s.label} icon="time-outline" active={slot === s.key} onPress={() => setSlot(s.key)} />
            ))}
          </Row>
        </View>

        <View style={{ gap: spacing.md }}>
          <Text variant="h3">Visit address</Text>
          <MapPicker
            height={230}
            onChange={(a) => {
              setAddress(a);
              setLine(a.line);
            }}
          />
          <Input icon="navigate-outline" value={line} onChangeText={setLine} placeholder="Address" multiline />
          <Input label="Notes for technician" icon="chatbubble-ellipses-outline" value={notes} onChangeText={setNotes} placeholder="e.g. Water leaking from the tap" multiline />
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.lg, paddingBottom: insets.bottom + spacing.lg, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border }}>
        <Button title="Confirm booking" icon="calendar" onPress={submit} loading={busy} disabled={!address} />
      </View>
    </View>
  );
}

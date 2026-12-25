// Dealer bulk order: one table with every product, a quantity per row (starting at the
// minimum wholesale qty), and a sticky total. "Review order" loads it all into the cart.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_LABELS, formatINR, type Category } from '@shared';
import { Button, Chip, Row, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProducts } from '@/features/products/ProductsProvider';
import { useCart } from '@/stores/cart';
import { radius, spacing, useTheme } from '@/theme';

export default function BulkOrder() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { isApprovedDealer } = useAuth();
  const { products } = useProducts();
  const cartLines = useCart((s) => s.lines);
  const replaceAll = useCart((s) => s.replaceAll);
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(cartLines.map((l) => [l.productId, l.qty])));
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [search, setSearch] = useState('');

  const shown = useMemo(() => {
    const s = search.trim().toLowerCase();
    return products
      .filter((p) => (category === 'all' || p.category === category) && (!s || p.name.toLowerCase().includes(s)))
      .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  }, [products, category, search]);

  const selected = products.filter((p) => (qty[p.id] ?? 0) > 0);
  const total = selected.reduce((s, p) => s + p.dealerPrice * qty[p.id], 0);
  const retail = selected.reduce((s, p) => s + p.price * qty[p.id], 0);
  const units = selected.reduce((n, p) => n + qty[p.id], 0);

  if (!isApprovedDealer) return <Redirect href="/(tabs)" />;

  function change(id: string, min: number, delta: number) {
    setQty((q) => {
      const cur = q[id] ?? 0;
      // From 0, the first tap jumps to the wholesale minimum; below the minimum goes back to 0.
      let next = cur === 0 && delta > 0 ? min : cur + delta;
      if (next < min) next = 0;
      return { ...q, [id]: next };
    });
  }

  function review() {
    replaceAll(selected.map((p) => ({ productId: p.id, qty: qty[p.id] })));
    router.push('/(tabs)/cart');
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingTop: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search products" placeholderTextColor={colors.muted} style={{ flex: 1, paddingVertical: 11, color: colors.text }} />
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, padding: spacing.lg, paddingVertical: spacing.md }} style={{ flexGrow: 0 }}>
        <Chip label="All" active={category === 'all'} onPress={() => setCategory('all')} />
        {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
          <Chip key={c} label={CATEGORY_LABELS[c]} active={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>

      <FlatList
        data={shown}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 200 }}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.border }} />}
        renderItem={({ item: p }) => {
          const q = qty[p.id] ?? 0;
          return (
            <Row style={{ gap: spacing.md, paddingVertical: spacing.md, backgroundColor: q ? colors.dealerSoft : 'transparent', marginHorizontal: -spacing.sm, paddingHorizontal: spacing.sm, borderRadius: radius.sm }}>
              <Pressable onPress={() => router.push(`/product/${p.id}`)} style={{ width: 52, height: 52, backgroundColor: colors.imageBg, borderRadius: radius.sm, padding: 3 }}>
                <Image source={p.images[0]} style={{ flex: 1 }} contentFit="contain" />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text variant="label" numberOfLines={1}>
                  {p.name}
                </Text>
                <Row style={{ gap: 6 }}>
                  <Text variant="caption" color={colors.dealer} style={{ fontWeight: '700' }}>
                    {formatINR(p.dealerPrice)}
                  </Text>
                  <Text variant="caption" muted style={{ textDecorationLine: 'line-through' }}>
                    {formatINR(p.price)}
                  </Text>
                </Row>
                <Text variant="caption" muted>
                  Min {p.minDealerQty} · Stock {p.stock}
                </Text>
              </View>
              <Row style={{ gap: 6 }}>
                <Pressable onPress={() => change(p.id, p.minDealerQty, -1)} disabled={!q} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', opacity: q ? 1 : 0.4 }}>
                  <Ionicons name="remove" size={16} color={colors.dealer} />
                </Pressable>
                <Text variant="label" style={{ minWidth: 30, textAlign: 'center' }}>
                  {q}
                </Text>
                <Pressable onPress={() => change(p.id, p.minDealerQty, 1)} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: colors.dealer, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="add" size={16} color="#fff" />
                </Pressable>
              </Row>
            </Row>
          );
        }}
      />

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.lg, paddingBottom: insets.bottom + spacing.lg, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border, gap: spacing.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Text variant="caption" muted>
              {selected.length} products · {units} units
            </Text>
            <Text variant="h2" color={colors.dealer}>
              {formatINR(total)}
            </Text>
          </View>
          {retail > total ? (
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="caption" muted>
                You save
              </Text>
              <Text variant="h3" color={colors.success}>
                {formatINR(retail - total)}
              </Text>
            </View>
          ) : null}
        </Row>
        <Button title="Review bulk order" variant="dealer" icon="cart" disabled={!selected.length} onPress={review} />
      </View>
    </View>
  );
}

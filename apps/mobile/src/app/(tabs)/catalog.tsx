import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, TextInput, View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_LABELS, type Category } from '@shared';
import { ProductCard } from '@/components/ProductCard';
import { Chip, EmptyState, Skeleton, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProducts } from '@/features/products/ProductsProvider';
import { radius, spacing, useTheme } from '@/theme';

type Sort = 'popular' | 'price_asc' | 'price_desc' | 'rating';
const SORTS: { key: Sort; label: string }[] = [
  { key: 'popular', label: 'Popular' },
  { key: 'price_asc', label: 'Price ↑' },
  { key: 'price_desc', label: 'Price ↓' },
  { key: 'rating', label: 'Top rated' },
];

export default function Catalog() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: Category; focus?: string }>();
  const { products, loading, error } = useProducts();
  const { isApprovedDealer } = useAuth();
  const [category, setCategory] = useState<Category | 'all'>(params.category ?? 'all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('popular');
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Deep links from Home (category chips / search bar).
  useEffect(() => {
    if (params.category) setCategory(params.category);
  }, [params.category]);
  useEffect(() => {
    if (params.focus) setTimeout(() => inputRef.current?.focus(), 250);
  }, [params.focus]);

  const shown = useMemo(() => {
    const s = search.trim().toLowerCase();
    const price = (p: (typeof products)[number]) => (isApprovedDealer ? p.dealerPrice : p.price);
    const list = products.filter(
      (p) => (category === 'all' || p.category === category) && (!s || p.name.toLowerCase().includes(s) || p.brand.toLowerCase().includes(s) || p.description.toLowerCase().includes(s)),
    );
    const sorters: Record<Sort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      popular: (a, b) => Number(b.featured) - Number(a.featured) || b.reviewCount - a.reviewCount,
      price_asc: (a, b) => price(a) - price(b),
      price_desc: (a, b) => price(b) - price(a),
      rating: (a, b) => b.rating - a.rating,
    };
    return list.sort(sorters[sort]);
  }, [products, category, search, sort, isApprovedDealer]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top + spacing.sm }}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text variant="title">Shop</Text>
          <Text muted variant="caption">
            {shown.length} products
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            ref={inputRef}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name or brand"
            placeholderTextColor={colors.muted}
            style={{ flex: 1, paddingVertical: 12, color: colors.text, fontSize: 15 }}
            returnKeyType="search"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md }} style={{ flexGrow: 0 }}>
        <Chip label="All" active={category === 'all'} onPress={() => setCategory('all')} />
        {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
          <Chip key={c} label={CATEGORY_LABELS[c]} active={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md }} style={{ flexGrow: 0 }}>
        {SORTS.map((s) => (
          <Pressable
            key={s.key}
            onPress={() => setSort(s.key)}
            style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: sort === s.key ? colors.primarySoft : 'transparent' }}
          >
            <Text variant="caption" color={sort === s.key ? colors.primary : colors.muted} style={{ fontWeight: '700' }}>
              {s.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, paddingHorizontal: spacing.lg }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} style={{ width: '47.8%', height: 260 }} />
          ))}
        </View>
      ) : error ? (
        <EmptyState icon="cloud-offline-outline" title="Couldn't load products" subtitle={error} />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(p) => p.id}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.md }}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}
          renderItem={({ item, index }) => <ProductCard product={item} index={index} />}
          ListEmptyComponent={<EmptyState icon="search-outline" title="No matches" subtitle="Try a different search or category." />}
          initialNumToRender={8}
          windowSize={7}
        />
      )}
    </View>
  );
}

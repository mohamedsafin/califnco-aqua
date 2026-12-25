import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_LABELS, type Category } from '@shared';
import { ProductCard } from '@/components/ProductCard';
import { SectionHeader, Skeleton, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProducts } from '@/features/products/ProductsProvider';
import { useSettings } from '@/stores/settings';
import { radius, spacing, useTheme } from '@/theme';

const CATEGORY_ICONS: Record<Category, keyof typeof Ionicons.glyphMap> = {
  purifier: 'water',
  dispenser: 'beer-outline',
  pump: 'speedometer-outline',
  filter: 'funnel-outline',
  spare: 'construct-outline',
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, isApprovedDealer } = useAuth();
  const { products, loading } = useProducts();
  const setThemeMode = useSettings((s) => s.setThemeMode);

  const featured = useMemo(() => products.filter((p) => p.featured), [products]);
  const bestSellers = useMemo(() => [...products].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 6), [products]);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text muted variant="caption">
            {greeting()} 👋
          </Text>
          <Text variant="h2" numberOfLines={1}>
            {isApprovedDealer ? profile?.businessName : profile?.name?.split(' ')[0] ?? 'there'}
          </Text>
        </View>
        <Pressable
          onPress={() => setThemeMode(isDark ? 'light' : 'dark')}
          style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
          accessibilityLabel="Toggle dark mode"
        >
          <Ionicons name={isDark ? 'sunny' : 'moon'} size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Search */}
      <Pressable
        onPress={() => router.push('/(tabs)/catalog?focus=1')}
        style={{ margin: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 14 }}
      >
        <Ionicons name="search" size={18} color={colors.muted} />
        <Text muted>Search purifiers, filters, spares…</Text>
      </Pressable>

      {/* Hero */}
      <Animated.View entering={FadeInDown.duration(500)} style={{ paddingHorizontal: spacing.lg }}>
        <LinearGradient
          colors={isApprovedDealer ? ['#7C3AED', '#5B21B6'] : ['#0E7490', '#0B3B4A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden' }}
        >
          <Ionicons name={isApprovedDealer ? 'storefront' : 'water'} size={140} color="rgba(255,255,255,0.08)" style={{ position: 'absolute', right: -20, bottom: -30 }} />
          <Text variant="caption" color="rgba(255,255,255,0.8)" style={{ fontWeight: '700', letterSpacing: 1 }}>
            {isApprovedDealer ? 'DEALER PROGRAM' : 'LIMITED OFFER'}
          </Text>
          <Text variant="h2" color="#fff" style={{ marginTop: 6, fontSize: 22 }}>
            {isApprovedDealer ? 'Wholesale prices unlocked' : 'Free installation on every purifier'}
          </Text>
          <Text color="rgba(255,255,255,0.85)" style={{ marginTop: 4 }}>
            {isApprovedDealer ? 'Up to 24% below retail on all 55 products.' : 'Plus 1 year warranty and doorstep service in Chennai.'}
          </Text>
          <Pressable
            onPress={() => router.push(isApprovedDealer ? '/dealer/bulk' : '/(tabs)/catalog?category=purifier')}
            style={{ marginTop: spacing.lg, alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 10 }}
          >
            <Text variant="label" color={isApprovedDealer ? '#5B21B6' : '#0E7490'}>
              {isApprovedDealer ? 'Start bulk order →' : 'Shop purifiers →'}
            </Text>
          </Pressable>
        </LinearGradient>
      </Animated.View>

      {/* Categories */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionHeader title="Categories" />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {(Object.keys(CATEGORY_LABELS) as Category[]).map((c, i) => (
            <Animated.View key={c} entering={FadeInRight.delay(i * 60)}>
              <Pressable onPress={() => router.push(`/(tabs)/catalog?category=${c}`)} style={{ alignItems: 'center', gap: 6, width: 64 }}>
                <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={CATEGORY_ICONS[c]} size={24} color={colors.primary} />
                </View>
                <Text variant="caption" style={{ textAlign: 'center', fontWeight: '600' }} numberOfLines={1}>
                  {CATEGORY_LABELS[c].replace('Water ', '')}
                </Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      </View>

      {/* Service CTA */}
      <Pressable
        onPress={() => router.push('/service/book')}
        style={{ margin: spacing.lg, marginTop: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border }}
      >
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="construct" size={24} color="#B45309" />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="h3">Book a technician</Text>
          <Text muted variant="caption">
            Installation · Repair · Filter change · AMC
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>

      {/* Featured */}
      <View style={{ marginTop: spacing.md }}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SectionHeader title="Featured" action="See all" onAction={() => router.push('/(tabs)/catalog')} />
        </View>
        {loading ? (
          <View style={{ flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg }}>
            <Skeleton style={{ width: 170, height: 260 }} />
            <Skeleton style={{ width: 170, height: 260 }} />
          </View>
        ) : (
          <FlatList
            horizontal
            data={featured}
            keyExtractor={(p) => p.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
            renderItem={({ item, index }) => <ProductCard product={item} index={index} width={170} />}
          />
        )}
      </View>

      {/* Best sellers */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionHeader title="Best sellers" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
          {bestSellers.map((p, i) => (
            <View key={p.id} style={{ width: '47.8%' }}>
              <ProductCard product={p} index={i} />
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

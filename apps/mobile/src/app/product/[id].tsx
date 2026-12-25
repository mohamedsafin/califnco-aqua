import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_LABELS, formatINR } from '@shared';
import { ImageLightbox } from '@/components/ImageLightbox';
import { PriceTag } from '@/components/PriceTag';
import { ProductCard } from '@/components/ProductCard';
import { Badge, Button, Card, EmptyState, QtyStepper, Row, SectionHeader, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProducts } from '@/features/products/ProductsProvider';
import { useCart, useCartCount } from '@/stores/cart';
import { radius, spacing, useTheme } from '@/theme';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { byId, products } = useProducts();
  const { isApprovedDealer } = useAuth();
  const add = useCart((s) => s.add);
  const cartCount = useCartCount();
  const product = byId[id];
  const [qty, setQty] = useState(isApprovedDealer && product ? product.minDealerQty : 1);
  const [zoom, setZoom] = useState(false);
  const [added, setAdded] = useState(false);
  const bump = useSharedValue(1);
  const bumpStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  const related = useMemo(() => (product ? products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 8) : []), [products, product]);

  if (!product) return <EmptyState icon="alert-circle-outline" title="Product not found" />;

  function addToCart(goToCart = false) {
    add(product.id, qty);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    bump.value = withSequence(withSpring(1.35), withSpring(1));
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
    if (goToCart) router.push('/(tabs)/cart');
  }

  const minQty = isApprovedDealer ? product.minDealerQty : 1;
  const unit = isApprovedDealer ? product.dealerPrice : product.price;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* Image */}
        <Pressable onPress={() => setZoom(true)} style={{ backgroundColor: colors.imageBg, paddingTop: insets.top + 50, height: 380 + insets.top }}>
          <Animated.View entering={FadeIn.duration(400)} style={{ flex: 1, padding: spacing.xl }}>
            <Image source={product.images[0]} style={{ flex: 1 }} contentFit="contain" transition={200} />
          </Animated.View>
          <View style={{ position: 'absolute', right: 16, bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(11,27,43,0.65)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Ionicons name="expand-outline" size={14} color="#fff" />
            <Text variant="caption" color="#fff">
              Tap to zoom
            </Text>
          </View>
        </Pressable>

        {/* Floating cart button */}
        <Animated.View style={[{ position: 'absolute', top: insets.top + 8, right: 16 }, bumpStyle]}>
          <Pressable onPress={() => router.push('/(tabs)/cart')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center', elevation: 3 }}>
            <Ionicons name="cart-outline" size={22} color="#0B1B2B" />
            {cartCount > 0 ? (
              <View style={{ position: 'absolute', top: -2, right: -2, backgroundColor: colors.accent, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                <Text variant="caption" color="#000" style={{ fontWeight: '800', fontSize: 11 }}>
                  {cartCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={{ padding: spacing.lg, gap: spacing.md, marginTop: -16, backgroundColor: colors.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }}>
          <Row style={{ gap: spacing.sm }}>
            <Badge label={CATEGORY_LABELS[product.category]} />
            <Badge label={product.brand} tone="muted" />
            {product.stock < 30 ? <Badge label={`Only ${product.stock} left`} tone="accent" /> : <Badge label="In stock" tone="success" />}
          </Row>
          <Text variant="h2" style={{ fontSize: 22 }}>
            {product.name}
          </Text>
          <Row style={{ gap: 6 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Ionicons key={i} name={i < Math.round(product.rating) ? 'star' : 'star-outline'} size={15} color={colors.accent} />
            ))}
            <Text variant="caption" muted>
              {product.rating} · {product.reviewCount} reviews
            </Text>
          </Row>
          <PriceTag product={product} size="lg" />
          {isApprovedDealer ? (
            <Card style={{ backgroundColor: colors.dealerSoft, borderColor: colors.dealerSoft, padding: spacing.md }}>
              <Text variant="caption" color={colors.dealer} style={{ fontWeight: '600' }}>
                Minimum order {product.minDealerQty} units · You save {formatINR((product.price - product.dealerPrice) * product.minDealerQty)} on {product.minDealerQty} units
              </Text>
            </Card>
          ) : null}

          <Text muted style={{ lineHeight: 22 }}>
            {product.description}
          </Text>

          <View style={{ gap: 8 }}>
            {product.highlights.map((h) => (
              <Row key={h} style={{ gap: 8 }}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <Text>{h}</Text>
              </Row>
            ))}
          </View>

          <Card style={{ padding: 0, marginTop: spacing.sm }}>
            <Text variant="h3" style={{ padding: spacing.lg, paddingBottom: spacing.sm }}>
              Specifications
            </Text>
            {Object.entries(product.specs).map(([k, v], i) => (
              <Row key={k} style={{ paddingHorizontal: spacing.lg, paddingVertical: 10, backgroundColor: i % 2 ? 'transparent' : colors.cardAlt }}>
                <Text muted style={{ flex: 1 }}>
                  {k}
                </Text>
                <Text variant="label" style={{ flex: 1.3, textAlign: 'right' }}>
                  {v}
                </Text>
              </Row>
            ))}
          </Card>

          {product.category === 'purifier' || product.category === 'dispenser' ? (
            <Pressable onPress={() => router.push(`/service/book?productId=${product.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.primarySoft }}>
              <Ionicons name="construct-outline" size={20} color={colors.primary} />
              <Text variant="label" color={colors.primary} style={{ flex: 1 }}>
                Book installation or service for this product
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.primary} />
            </Pressable>
          ) : null}
        </Animated.View>

        {related.length ? (
          <View style={{ marginTop: spacing.md }}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SectionHeader title="You may also like" />
            </View>
            <FlatList
              horizontal
              data={related}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
              renderItem={({ item }) => <ProductCard product={item} width={160} />}
            />
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom bar */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: insets.bottom + spacing.md, paddingTop: spacing.md, paddingHorizontal: spacing.lg, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border, gap: spacing.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <QtyStepper value={qty} min={minQty} onChange={setQty} />
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="caption" muted>
              Total
            </Text>
            <Text variant="h2">{formatINR(unit * qty)}</Text>
          </View>
        </Row>
        <Row style={{ gap: spacing.sm }}>
          <Button title={added ? 'Added ✓' : 'Add to cart'} variant="secondary" icon={added ? undefined : 'cart-outline'} onPress={() => addToCart(false)} style={{ flex: 1 }} />
          <Button title="Buy now" variant={isApprovedDealer ? 'dealer' : 'primary'} onPress={() => addToCart(true)} style={{ flex: 1 }} />
        </Row>
      </View>

      <ImageLightbox uri={product.images[0]} title={product.name} visible={zoom} onClose={() => setZoom(false)} />
    </View>
  );
}

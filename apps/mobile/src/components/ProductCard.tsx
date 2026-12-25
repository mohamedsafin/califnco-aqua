import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { Product } from '@shared';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCart } from '@/stores/cart';
import { radius, spacing, useTheme } from '@/theme';
import { PriceTag } from './PriceTag';
import { Text } from './ui';

function ProductCardBase({ product, index = 0, width }: { product: Product; index?: number; width?: number }) {
  const { colors } = useTheme();
  const { isApprovedDealer } = useAuth();
  const add = useCart((s) => s.add);

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 50).springify().damping(18)} style={{ width, flex: width ? undefined : 1 }}>
      <Pressable
        onPress={() => router.push(`/product/${product.id}`)}
        style={({ pressed }) => ({
          backgroundColor: colors.card,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: 'hidden',
          transform: [{ scale: pressed ? 0.98 : 1 }],
        })}
      >
        <View style={{ backgroundColor: colors.imageBg, aspectRatio: 1, padding: spacing.sm }}>
          <Image source={product.images[0]} style={{ flex: 1 }} contentFit="contain" transition={250} recyclingKey={product.id} />
          {product.stock < 30 ? (
            <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: '#FEF3C7', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Text variant="caption" color="#B45309" style={{ fontWeight: '700', fontSize: 10.5 }}>
                Only {product.stock} left
              </Text>
            </View>
          ) : null}
        </View>
        <View style={{ padding: spacing.md, gap: 6 }}>
          <Text variant="label" numberOfLines={2} style={{ minHeight: 38 }}>
            {product.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="star" size={12} color={colors.accent} />
            <Text variant="caption" muted>
              {product.rating} ({product.reviewCount})
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <PriceTag product={product} />
              {isApprovedDealer ? (
                <Text variant="caption" muted>
                  Min {product.minDealerQty} units
                </Text>
              ) : null}
            </View>
            <Pressable
              hitSlop={8}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                add(product.id, isApprovedDealer ? product.minDealerQty : 1);
              }}
              style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: isApprovedDealer ? colors.dealer : colors.primary, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="add" size={20} color="#fff" />
            </Pressable>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export const ProductCard = memo(ProductCardBase);

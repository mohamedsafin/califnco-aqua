// Small design-system primitives. Every screen builds on these so spacing, colours and
// dark mode stay consistent.
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { forwardRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';
import { radius, spacing, useTheme } from '@/theme';

type Variant = 'title' | 'h2' | 'h3' | 'body' | 'label' | 'caption';
const SIZES: Record<Variant, TextStyle> = {
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  h3: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21 },
  label: { fontSize: 14, fontWeight: '600' },
  caption: { fontSize: 12.5 },
};

export function Text({ variant = 'body', muted, color, style, ...rest }: TextProps & { variant?: Variant; muted?: boolean; color?: string }) {
  const { colors } = useTheme();
  return <RNText {...rest} style={[SIZES[variant], { color: color ?? (muted ? colors.muted : colors.text) }, style]} />;
}

export function Card({ style, ...rest }: ViewProps) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[{ backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg }, style]}
    />
  );
}

type ButtonProps = Omit<PressableProps, 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'dealer' | 'danger';
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  size?: 'md' | 'lg';
};

export function Button({ title, variant = 'primary', loading, icon, style, disabled, onPress, size = 'lg', ...rest }: ButtonProps) {
  const { colors } = useTheme();
  const bg = {
    primary: colors.primary,
    dealer: colors.dealer,
    danger: colors.danger,
    secondary: colors.primarySoft,
    ghost: 'transparent',
  }[variant];
  const fg = variant === 'secondary' || variant === 'ghost' ? colors.primary : variant === 'primary' ? colors.primaryText : '#fff';
  return (
    <Pressable
      {...rest}
      disabled={disabled || loading}
      onPress={(e) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress?.(e);
      }}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: radius.md,
          paddingVertical: size === 'lg' ? 15 : 10,
          paddingHorizontal: spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <RNText style={{ color: fg, fontWeight: '700', fontSize: size === 'lg' ? 16 : 14 }}>{title}</RNText>
    </Pressable>
  );
}

export const Input = forwardRef<React.ComponentRef<typeof TextInput>, TextInputProps & { label?: string; icon?: keyof typeof Ionicons.glyphMap; error?: string }>(
  function Input({ label, icon, error, style, ...rest }, ref) {
    const { colors } = useTheme();
    return (
      <View style={{ gap: 6 }}>
        {label ? <Text variant="label">{label}</Text> : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radius.md,
            paddingHorizontal: spacing.md,
          }}
        >
          {icon ? <Ionicons name={icon} size={18} color={colors.muted} /> : null}
          <TextInput
            ref={ref}
            placeholderTextColor={colors.muted}
            {...rest}
            style={[{ flex: 1, paddingVertical: 13, fontSize: 15, color: colors.text }, style]}
          />
        </View>
        {error ? <Text variant="caption" color={colors.danger}>{error}</Text> : null}
      </View>
    );
  },
);

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: radius.pill,
        backgroundColor: active ? colors.primary : colors.card,
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.border,
      }}
    >
      {icon ? <Ionicons name={icon} size={15} color={active ? colors.primaryText : colors.muted} /> : null}
      <RNText style={{ color: active ? colors.primaryText : colors.text, fontWeight: '600', fontSize: 13.5 }}>{label}</RNText>
    </Pressable>
  );
}

export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'dealer' | 'success' | 'accent' | 'muted' }) {
  const { colors } = useTheme();
  const map = {
    primary: [colors.primarySoft, colors.primary],
    dealer: [colors.dealerSoft, colors.dealer],
    success: [colors.successSoft, colors.success],
    accent: ['#FEF3C7', '#B45309'],
    muted: [colors.cardAlt, colors.muted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, alignSelf: 'flex-start' }}>
      <RNText style={{ color: fg, fontSize: 11, fontWeight: '700', letterSpacing: 0.3 }}>{label.toUpperCase()}</RNText>
    </View>
  );
}

export function QtyStepper({ value, onChange, min = 0, step = 1, compact }: { value: number; onChange: (v: number) => void; min?: number; step?: number; compact?: boolean }) {
  const { colors } = useTheme();
  const size = compact ? 30 : 38;
  const btn = (icon: 'remove' | 'add', next: number, disabled: boolean) => (
    <Pressable
      disabled={disabled}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onChange(next);
      }}
      style={{ width: size, height: size, borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}
    >
      <Ionicons name={icon} size={compact ? 16 : 20} color={colors.primary} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 8 : 12 }}>
      {btn('remove', Math.max(min, value - step), value <= min)}
      <Text variant="h3" style={{ minWidth: compact ? 26 : 32, textAlign: 'center' }}>
        {value}
      </Text>
      {btn('add', value + step, false)}
    </View>
  );
}

export function EmptyState({ icon, title, subtitle, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string; action?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, gap: spacing.md, flex: 1 }}>
      <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={38} color={colors.primary} />
      </View>
      <Text variant="h3" style={{ textAlign: 'center' }}>{title}</Text>
      {subtitle ? <Text muted style={{ textAlign: 'center' }}>{subtitle}</Text> : null}
      {action}
    </View>
  );
}

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const o = useSharedValue(0.5);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ backgroundColor: colors.cardAlt, borderRadius: radius.md }, anim, style]} />;
}

export function Row({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[{ flexDirection: 'row', alignItems: 'center' }, style]} />;
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border, marginVertical: spacing.md }} />;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: spacing.md }}>
      <Text variant="h2">{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10}>
          <Text variant="label" color={colors.primary}>
            {action}
          </Text>
        </Pressable>
      ) : null}
    </Row>
  );
}

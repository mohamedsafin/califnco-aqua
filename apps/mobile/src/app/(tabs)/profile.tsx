import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatINR, REFERRAL_DISCOUNT_PCT, REFERRER_REWARD } from '@shared';
import { Badge, Card, Row, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCart } from '@/stores/cart';
import { useSettings, type ThemeMode } from '@/stores/settings';
import { radius, spacing, useTheme } from '@/theme';

export default function Profile() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, isApprovedDealer, logout } = useAuth();
  const { themeMode, setThemeMode } = useSettings();
  const clearCart = useCart((s) => s.clear);

  if (!profile) return null;
  const initials = profile.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  async function shareReferral() {
    await Share.share({
      message: `Get ${REFERRAL_DISCOUNT_PCT}% off your first water purifier order on Califnco Aqua! Use my referral code ${profile!.referralCode} when you sign up.`,
    });
  }

  async function copyCode() {
    await Clipboard.setStringAsync(profile!.referralCode);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Alert.alert('Copied', 'Referral code copied to clipboard.');
  }

  function confirmLogout() {
    Alert.alert('Sign out?', 'You can sign back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          clearCart();
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  const menu: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; show?: boolean }[] = [
    { icon: 'layers-outline', label: 'Bulk order', onPress: () => router.push('/dealer/bulk'), show: isApprovedDealer },
    { icon: 'receipt-outline', label: 'My orders', onPress: () => router.push('/(tabs)/orders') },
    { icon: 'construct-outline', label: 'Book a service', onPress: () => router.push('/service/book') },
    { icon: 'build-outline', label: 'My service requests', onPress: () => router.push('/(tabs)/orders?tab=service') },
  ];

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing.sm, padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl }}>
      <Text variant="title">Profile</Text>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: isApprovedDealer ? colors.dealer : colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="h2" color="#fff">
            {initials}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="h3">{profile.name}</Text>
          {profile.businessName ? <Text muted>{profile.businessName}</Text> : null}
          <Text variant="caption" muted>
            {profile.email} · {profile.phone}
          </Text>
          <View style={{ marginTop: 4 }}>
            <Badge label={isApprovedDealer ? 'Verified dealer' : 'Customer'} tone={isApprovedDealer ? 'dealer' : 'primary'} />
          </View>
        </View>
      </Card>

      {/* Referral */}
      {!isApprovedDealer ? (
        <LinearGradient colors={['#F59E0B', '#EA580C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm }}>
          <Row style={{ gap: 8 }}>
            <Ionicons name="gift" size={20} color="#fff" />
            <Text variant="h3" color="#fff">
              Refer & earn {formatINR(REFERRER_REWARD)}
            </Text>
          </Row>
          <Text color="rgba(255,255,255,0.92)" variant="caption">
            Friends get {REFERRAL_DISCOUNT_PCT}% off their first order. You get {formatINR(REFERRER_REWARD)} wallet credit when they buy.
          </Text>
          <Row style={{ gap: spacing.sm, marginTop: 4 }}>
            <Pressable onPress={copyCode} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: '#fff' }}>
              <Text variant="h3" color="#fff" style={{ letterSpacing: 2 }}>
                {profile.referralCode}
              </Text>
              <Ionicons name="copy-outline" size={16} color="#fff" />
            </Pressable>
            <Pressable onPress={shareReferral} style={{ backgroundColor: '#fff', borderRadius: radius.sm, paddingHorizontal: 16, justifyContent: 'center' }}>
              <Text variant="label" color="#EA580C">
                Share
              </Text>
            </Pressable>
          </Row>
          <Text variant="caption" color="#fff" style={{ fontWeight: '700' }}>
            Wallet credit: {formatINR(profile.walletCredit ?? 0)}
          </Text>
        </LinearGradient>
      ) : null}

      {/* Appearance */}
      <Card style={{ gap: spacing.md }}>
        <Text variant="h3">Appearance</Text>
        <View style={{ flexDirection: 'row', backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 4 }}>
          {(['system', 'light', 'dark'] as ThemeMode[]).map((m) => (
            <Pressable key={m} onPress={() => setThemeMode(m)} style={{ flex: 1, paddingVertical: 10, borderRadius: radius.sm, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6, backgroundColor: themeMode === m ? colors.card : 'transparent' }}>
              <Ionicons name={m === 'system' ? 'phone-portrait-outline' : m === 'light' ? 'sunny-outline' : 'moon-outline'} size={16} color={themeMode === m ? colors.primary : colors.muted} />
              <Text variant="label" color={themeMode === m ? colors.text : colors.muted} style={{ textTransform: 'capitalize' }}>
                {m}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={{ padding: 0 }}>
        {menu
          .filter((m) => m.show !== false)
          .map((m, i) => (
            <Pressable key={m.label} onPress={m.onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderTopWidth: i ? 1 : 0, borderColor: colors.border, opacity: pressed ? 0.7 : 1 })}>
              <Ionicons name={m.icon} size={20} color={colors.primary} />
              <Text style={{ flex: 1 }}>{m.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
      </Card>

      <Pressable onPress={confirmLogout} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', padding: spacing.lg }}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text variant="label" color={colors.danger}>
          Sign out
        </Text>
      </Pressable>
      <Text variant="caption" muted style={{ textAlign: 'center' }}>
        Califnco Aqua v1.0.0
      </Text>
    </ScrollView>
  );
}

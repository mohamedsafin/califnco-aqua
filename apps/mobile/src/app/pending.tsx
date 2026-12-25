// Dealer waiting room. The profile is a live Firestore listener, so when the admin taps
// "Approve" in the web panel this screen moves on by itself.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { spacing, useTheme } from '@/theme';

export default function Pending() {
  const { colors } = useTheme();
  const { profile, logout, user } = useAuth();
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1.08, { duration: 900 }), withTiming(1, { duration: 900 })), -1);
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  useEffect(() => {
    if (!user) router.replace('/(auth)/login');
    else if (profile?.dealerStatus === 'approved') router.replace('/(tabs)');
  }, [profile?.dealerStatus, user]);

  const rejected = profile?.dealerStatus === 'rejected';

  return (
    <SafeAreaView style={{ flex: 1, padding: spacing.xl, justifyContent: 'center', gap: spacing.xl }}>
      <Animated.View entering={ZoomIn.springify()} style={[{ alignSelf: 'center' }, !rejected && pulseStyle]}>
        <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: rejected ? '#FFE4E6' : colors.dealerSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={rejected ? 'close-circle' : 'hourglass'} size={56} color={rejected ? colors.danger : colors.dealer} />
        </View>
      </Animated.View>
      <View style={{ gap: spacing.sm }}>
        <Text variant="title" style={{ textAlign: 'center' }}>
          {rejected ? 'Application not approved' : 'Application under review'}
        </Text>
        <Text muted style={{ textAlign: 'center' }}>
          {rejected
            ? 'Please contact Califnco support for more details.'
            : "Thanks for applying as a dealer! Our team is reviewing your details. This screen updates automatically once you're approved."}
        </Text>
      </View>
      {profile ? (
        <Card style={{ gap: 6 }}>
          <Text variant="label">{profile.businessName}</Text>
          <Text muted variant="caption">
            {profile.name} · {profile.phone}
          </Text>
          <Text muted variant="caption">
            {profile.email}
          </Text>
        </Card>
      ) : null}
      <Button title="Sign out" variant="secondary" icon="log-out-outline" onPress={logout} />
    </SafeAreaView>
  );
}

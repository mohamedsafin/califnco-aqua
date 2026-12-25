// Entry gate: decides where the user goes based on auth + profile state.
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme';

export default function Gate() {
  const { user, profile, initializing } = useAuth();
  const { colors } = useTheme();

  if (initializing || (user && profile === undefined)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (!user) return <Redirect href="/(auth)/login" />;
  if (profile === null) return <Redirect href="/(auth)/register?complete=1" />;
  if (profile?.role === 'dealer' && profile.dealerStatus !== 'approved') return <Redirect href="/pending" />;
  return <Redirect href="/(tabs)" />;
}

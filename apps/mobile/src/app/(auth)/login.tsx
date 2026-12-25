import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router } from 'expo-router';
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Input, Text } from '@/components/ui';
import { authErrorMessage } from '@/features/auth/errors';
import { auth } from '@/lib/firebase';
import { radius, spacing, useTheme } from '@/theme';

export default function Login() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace('/');
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    if (!email.trim()) return setError('Enter your email first, then tap "Forgot password".');
    try {
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert('Check your inbox', 'We sent you a password reset link.');
    } catch (e) {
      setError(authErrorMessage(e));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={['#0E7490', '#155E75', '#0B3B4A']} style={{ paddingTop: insets.top + 48, paddingBottom: 56, paddingHorizontal: spacing.xl }}>
          <Animated.View entering={FadeInUp.duration(600)}>
            <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg }}>
              <Ionicons name="water" size={36} color="#fff" />
            </View>
            <Text variant="title" color="#fff" style={{ fontSize: 30 }}>
              Califnco Aqua
            </Text>
            <Text color="rgba(255,255,255,0.85)" style={{ marginTop: 6 }}>
              Pure water solutions: purifiers, dispensers, filters and expert service.
            </Text>
          </Animated.View>
        </LinearGradient>

        <Animated.View
          entering={FadeInDown.delay(150).duration(500)}
          style={{ flex: 1, marginTop: -28, backgroundColor: colors.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xl, gap: spacing.lg }}
        >
          <Text variant="h2">Welcome back</Text>
          <Input label="Email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@example.com" />
          <View>
            <Input
              label="Password"
              icon="lock-closed-outline"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPw}
              placeholder="••••••••"
              onSubmitEditing={submit}
            />
            <Pressable onPress={() => setShowPw((s) => !s)} style={{ position: 'absolute', right: 14, top: 40 }} hitSlop={10}>
              <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
            </Pressable>
          </View>
          <Pressable onPress={forgot} style={{ alignSelf: 'flex-end' }}>
            <Text variant="label" color={colors.primary}>
              Forgot password?
            </Text>
          </Pressable>
          {error ? (
            <Text color={colors.danger} variant="caption">
              {error}
            </Text>
          ) : null}
          <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: spacing.sm }}>
            <Text muted>New here?</Text>
            <Link href="/(auth)/register" asChild>
              <Pressable>
                <Text variant="label" color={colors.primary}>
                  Create an account
                </Text>
              </Pressable>
            </Link>
          </View>
          <Link href="/(auth)/register?role=dealer" asChild>
            <Pressable style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.dealerSoft }}>
              <Ionicons name="storefront-outline" size={18} color={colors.dealer} />
              <Text variant="label" color={colors.dealer}>
                Are you a dealer? Register for wholesale prices
              </Text>
            </Pressable>
          </Link>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

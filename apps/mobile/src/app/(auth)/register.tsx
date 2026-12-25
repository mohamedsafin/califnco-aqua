import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Input, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { authErrorMessage } from '@/features/auth/errors';
import { apiPost } from '@/lib/api';
import { auth } from '@/lib/firebase';
import { radius, spacing, useTheme } from '@/theme';

type Role = 'customer' | 'dealer';

export default function Register() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ role?: string; complete?: string }>();
  const { user, logout } = useAuth();
  // "complete" mode: the user is signed in but their profile wasn't created (e.g. network drop).
  const completing = params.complete === '1' && !!user;

  const [role, setRole] = useState<Role>(params.role === 'dealer' ? 'dealer' : 'customer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [gstin, setGstin] = useState('');
  const [referral, setReferral] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid =
    name.trim().length >= 2 &&
    /^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10)) &&
    (completing || (email.includes('@') && password.length >= 6)) &&
    (role === 'customer' || businessName.trim().length >= 2);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      if (!completing) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
          await updateProfile(cred.user, { displayName: name.trim() });
        } catch (e) {
          // An earlier attempt may have created the login but failed to save the profile.
          // Same email and password: sign in and finish the profile instead of getting stuck.
          if ((e as { code?: string }).code !== 'auth/email-already-in-use') throw e;
          await signInWithEmailAndPassword(auth, email.trim(), password);
        }
      }
      await apiPost('/api/users/bootstrap', {
        name: name.trim(),
        phone: phone.replace(/\D/g, '').slice(-10),
        role,
        ...(role === 'dealer' ? { businessName: businessName.trim(), gstin: gstin.trim().toUpperCase() || undefined } : {}),
        ...(referral.trim() ? { referralCode: referral.trim().toUpperCase() } : {}),
      });
      router.replace('/');
    } catch (e) {
      setError(authErrorMessage(e));
      // If auth succeeded but the profile call failed, the gate will bring them back here in "complete" mode.
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingTop: insets.top + spacing.lg, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => (completing ? logout() : router.back())} hitSlop={10} style={{ alignSelf: 'flex-start' }}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Animated.View entering={FadeInDown.duration(400)}>
          <Text variant="title">{completing ? 'Complete your profile' : 'Create account'}</Text>
          <Text muted style={{ marginTop: 4 }}>
            {role === 'dealer' ? 'Dealer accounts are reviewed by our team before wholesale prices unlock.' : 'Shop purifiers, book service and track orders.'}
          </Text>
        </Animated.View>

        {/* Role switch */}
        <View style={{ flexDirection: 'row', backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 4 }}>
          {(['customer', 'dealer'] as Role[]).map((r) => {
            const active = role === r;
            return (
              <Pressable
                key={r}
                onPress={() => setRole(r)}
                style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: radius.sm, backgroundColor: active ? (r === 'dealer' ? colors.dealer : colors.primary) : 'transparent' }}
              >
                <Ionicons name={r === 'dealer' ? 'storefront' : 'person'} size={16} color={active ? '#fff' : colors.muted} />
                <Text variant="label" color={active ? '#fff' : colors.muted}>
                  {r === 'dealer' ? 'Dealer' : 'Customer'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Animated.View layout={LinearTransition} style={{ gap: spacing.lg }}>
          <Input label="Full name" icon="person-outline" value={name} onChangeText={setName} placeholder="Your name" autoComplete="name" />
          <Input label="Mobile number" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="10-digit mobile" maxLength={13} />
          {!completing ? (
            <>
              <Input label="Email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
              <Input label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters" />
            </>
          ) : null}

          {role === 'dealer' ? (
            <Animated.View entering={FadeIn} style={{ gap: spacing.lg }}>
              <Input label="Business name" icon="business-outline" value={businessName} onChangeText={setBusinessName} placeholder="e.g. Sri Lakshmi Water Systems" />
              <Input label="GSTIN (optional)" icon="document-text-outline" value={gstin} onChangeText={setGstin} autoCapitalize="characters" placeholder="33ABCDE1234F1Z5" maxLength={15} />
            </Animated.View>
          ) : (
            <Animated.View entering={FadeIn}>
              <Input label="Referral code (optional)" icon="gift-outline" value={referral} onChangeText={setReferral} autoCapitalize="characters" placeholder="Get 10% off your first order" maxLength={12} />
            </Animated.View>
          )}

          {error ? (
            <Text color={colors.danger} variant="caption">
              {error}
            </Text>
          ) : null}
          <Button title={role === 'dealer' ? 'Submit dealer application' : 'Create account'} variant={role === 'dealer' ? 'dealer' : 'primary'} onPress={submit} loading={busy} disabled={!valid} />
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState } from 'react';
import { isApprovedDealer, type UserDoc } from '@shared';
import { auth, db } from '@/lib/firebase';
import { registerForPush } from '@/lib/notifications';

export type Profile = UserDoc & { referralRedeemed?: boolean };

type AuthState = {
  user: User | null;
  /** undefined = still loading, null = signed in but profile not created yet */
  profile: Profile | null | undefined;
  initializing: boolean;
  isDealer: boolean;
  isApprovedDealer: boolean;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthState>({
  user: null,
  profile: undefined,
  initializing: true,
  isDealer: false,
  isApprovedDealer: false,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [initializing, setInitializing] = useState(true);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        if (!u) setProfile(undefined);
        setInitializing(false);
      }),
    [],
  );

  // Live profile: when the admin approves a dealer, this updates instantly and the app unlocks.
  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      doc(db, 'users', user.uid),
      (s) => setProfile(s.exists() ? (s.data() as Profile) : null),
      () => setProfile(null),
    );
  }, [user]);

  // Register this device for push once the profile exists.
  const hasProfile = !!profile;
  useEffect(() => {
    if (user && hasProfile) registerForPush(user.uid);
  }, [user, hasProfile]);

  const value: AuthState = {
    user,
    profile,
    initializing,
    isDealer: profile?.role === 'dealer',
    isApprovedDealer: isApprovedDealer(profile ?? null),
    logout: () => signOut(auth),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

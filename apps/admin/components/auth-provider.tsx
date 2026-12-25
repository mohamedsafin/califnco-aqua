"use client";
import { onIdTokenChanged, signOut, type User } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { auth } from "@/lib/firebase-client";

type AuthState = { user: User | null; isAdmin: boolean; loading: boolean; logout: () => Promise<void> };

const Ctx = createContext<AuthState>({ user: null, isAdmin: false, loading: true, logout: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, "logout">>({ user: null, isAdmin: false, loading: true });

  useEffect(
    () =>
      onIdTokenChanged(auth, async (user) => {
        if (!user) return setState({ user: null, isAdmin: false, loading: false });
        // Force refresh so a freshly-granted admin claim is picked up.
        const token = await user.getIdTokenResult(true);
        setState({ user, isAdmin: token.claims.admin === true, loading: false });
      }),
    [],
  );

  return <Ctx.Provider value={{ ...state, logout: () => signOut(auth) }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

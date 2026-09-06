import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { IS_BACKEND_CONNECTED, notConnected } from "./backend";
import type { CustomerProfile, SignUpInput } from "./types";

/**
 * Authentication is prepared for Supabase email/password auth:
 *
 *   Sign up  -> supabase.auth.signUp({ email, password })
 *              -> insert profile row (full name, mobile, address, city, pincode)
 *              -> Customer Dashboard
 *   Login    -> supabase.auth.signInWithPassword({ email, password })
 *              -> Customer Dashboard
 *   Logout   -> supabase.auth.signOut() -> Login page
 *
 * Passwords are only ever handed to Supabase Auth, never stored in `profiles`.
 * There is no local/fake sign-in: until the database is connected, both actions
 * surface a clear message.
 */

export type AuthStatus = "loading" | "signed-in" | "signed-out";

type AuthContextValue = {
  status: AuthStatus;
  profile: CustomerProfile | null;
  signUp: (input: SignUpInput) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);

  // Once connected: subscribe to supabase.auth.onAuthStateChange here and load
  // the matching `profiles` row for the session user.
  const value = useMemo<AuthContextValue>(
    () => ({
      status: profile ? "signed-in" : "signed-out",
      profile,
      signUp: async (_input) => {
        if (!IS_BACKEND_CONNECTED) notConnected("Creating your account");
        setProfile(null);
      },
      signIn: async (_email, _password) => {
        if (!IS_BACKEND_CONNECTED) notConnected("Signing in");
        setProfile(null);
      },
      signOut: async () => {
        setProfile(null);
      },
    }),
    [profile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}

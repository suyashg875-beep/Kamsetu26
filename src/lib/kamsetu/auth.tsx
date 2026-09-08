import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/lib/supabase";
import { describeError } from "./backend";
import type { CustomerProfile, SignUpInput } from "./types";

export type AuthStatus = "loading" | "signed-in" | "signed-out";

type AuthContextValue = {
  status: AuthStatus;
  profile: CustomerProfile | null;
  signUp: (input: SignUpInput) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function toCustomerProfile(
  user: {
    id: string;
    email?: string | null;
  },
  row: {
    full_name?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    pincode?: string | null;
  },
): CustomerProfile {
  return {
    id: user.id,
    fullName: row.full_name ?? "",
    mobile: row.phone ?? "",
    email: user.email ?? "",
    address: row.address ?? "",
    city: row.city ?? "",
    pincode: row.pincode ?? "",
  };
}

async function loadProfile(userId: string) {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw userError;
  }

  if (!user || user.id !== userId) {
    return null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, phone, address, city, pincode, role")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return toCustomerProfile(user, data);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [profile, setProfile] = useState<CustomerProfile | null>(null);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (!mounted) return;

        if (session?.user) {
          const profileData = await loadProfile(session.user.id);

          if (!mounted) return;

          if (profileData) {
            setProfile(profileData);
            setStatus("signed-in");
          } else {
            setProfile(null);
            setStatus("signed-out");
          }
        } else {
          setProfile(null);
          setStatus("signed-out");
        }
      } catch (error) {
        console.error("Auth initialization error:", error);

        if (mounted) {
          setProfile(null);
          setStatus("signed-out");
        }
      }
    }

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (!session?.user) {
        setProfile(null);
        setStatus("signed-out");
        return;
      }

      /*
       * Do not make Supabase calls directly inside
       * onAuthStateChange. Run the profile loading
       * after the auth callback finishes.
       */
      setTimeout(() => {
        if (!mounted) return;

        loadProfile(session.user.id)
          .then((profileData) => {
            if (!mounted) return;

            if (profileData) {
              setProfile(profileData);
              setStatus("signed-in");
            } else {
              setProfile(null);
              setStatus("signed-out");
            }
          })
          .catch((error) => {
            console.error("Auth state error:", error);

            if (mounted) {
              setProfile(null);
              setStatus("signed-out");
            }
          });
      }, 0);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      profile,

      signUp: async (input: SignUpInput) => {
        try {
          const email = input.email.trim();
          const password = input.password;

          if (!email) {
            throw new Error("Please enter your email address.");
          }

          if (!password) {
            throw new Error("Please enter a password.");
          }

          if (password.length < 6) {
            throw new Error(
              "Password must be at least 6 characters long.",
            );
          }

          /*
           * Create the Supabase Auth account.
           */
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
          });

          if (error) {
            throw error;
          }

          if (!data.user) {
            throw new Error("Account could not be created.");
          }

          /*
           * Save the customer's information in profiles.
           */
          const { data: profileData, error: profileError } =
            await supabase
              .from("profiles")
              .upsert(
                {
                  id: data.user.id,
                  full_name: input.fullName.trim(),
                  phone: input.mobile.trim(),
                  role: "customer",
                  address: input.address.trim(),
                  city: input.city.trim() || "Dhule",
                  pincode: input.pincode.trim(),
                },
                {
                  onConflict: "id",
                },
              )
              .select(
                "id, full_name, phone, address, city, pincode, role",
              )
              .single();

          if (profileError) {
            throw new Error(
              `Account was created, but profile could not be saved: ${profileError.message}`,
            );
          }

          /*
           * Email confirmation OFF means we should receive
           * a session immediately.
           */
          if (!data.session) {
            setProfile(null);
            setStatus("signed-out");

            throw new Error(
              "Account created, but no session was returned. Please check Supabase Email confirmation settings.",
            );
          }

          const customerProfile = toCustomerProfile(
            data.user,
            profileData,
          );

          setProfile(customerProfile);
          setStatus("signed-in");
        } catch (error) {
          console.error("Sign up error:", error);
          throw new Error(describeError(error));
        }
      },

      signIn: async (email: string, password: string) => {
        try {
          const { data, error } =
            await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            });

          if (error) {
            throw error;
          }

          if (!data.user) {
            throw new Error("Unable to sign in.");
          }

          const profileData = await loadProfile(data.user.id);

          if (!profileData) {
            throw new Error(
              "Login successful, but customer profile was not found.",
            );
          }

          setProfile(profileData);
          setStatus("signed-in");
        } catch (error) {
          console.error("Sign in error:", error);
          throw new Error(describeError(error));
        }
      },

      signOut: async () => {
        try {
          const { error } = await supabase.auth.signOut();

          if (error) {
            throw error;
          }

          setProfile(null);
          setStatus("signed-out");

          /*
           * Immediately redirect to the login page after logout.
           * This prevents the user from remaining on the current
           * protected page until a manual browser reload.
           */
          window.location.href = "/auth";
        } catch (error) {
          console.error("Sign out error:", error);
          throw new Error(describeError(error));
        }
      },
    }),
    [status, profile],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }

  return context;
}
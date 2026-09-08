import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Screen } from "@/components/kamsetu/Screen";
import { FormMessage } from "@/components/kamsetu/StateBlocks";
import { useAuth } from "@/lib/kamsetu/auth";
import { describeError } from "@/lib/kamsetu/backend";
import { DEFAULT_CITY } from "@/lib/kamsetu/catalog";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or sign up — KamSetu Dhule" },
      {
        name: "description",
        content:
          "Log in or create your KamSetu account to book verified home-service providers in Dhule, Maharashtra.",
      },
      { property: "og:title", content: "Sign in or sign up — KamSetu" },
      {
        property: "og:description",
        content: "Create your KamSetu account and book home services in Dhule.",
      },
    ],
  }),
  component: AuthPage,
});

const fieldClass =
  "mt-1 w-full min-h-12 rounded-2xl bg-card/80 px-4 text-[15px] text-ink ring-1 ring-border outline-none placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra";

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
  required = true,
  inputMode,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  inputMode?: "text" | "tel" | "numeric" | "email";
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
        {label}
      </span>

      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        inputMode={inputMode}
        autoComplete={autoComplete}
        className={fieldClass}
      />
    </label>
  );
}

function AuthPage() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);
    setBusy(true);

    const form = new FormData(event.currentTarget);

    try {
      console.log("LOGIN/SIGNUP STARTED");

      /*
       * =====================================================
       * LOGIN
       * =====================================================
       */
      if (mode === "login") {
        await signIn(
          String(form.get("email")),
          String(form.get("password")),
        );

        /*
         * Get the currently logged-in Supabase Auth user.
         */
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          throw new Error(
            `Unable to identify the logged-in user: ${userError.message}`,
          );
        }

        if (!user) {
          throw new Error("Unable to identify the logged-in user.");
        }

        console.log("AUTH USER:", user.id);

        /*
         * Get the user's profile and role.
         */
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          throw new Error(
            `Unable to load your profile: ${profileError.message}`,
          );
        }

        if (!profile) {
          throw new Error(
            "Your profile was not found. Please contact support.",
          );
        }

        console.log("USER ROLE:", profile.role);

        /*
         * =====================================================
         * PROVIDER → PROVIDER DASHBOARD
         * =====================================================
         */
        if (profile.role === "provider") {
          console.log(
            "PROVIDER LOGIN - NAVIGATING TO PROVIDER DASHBOARD",
          );

          await navigate({
            to: "/provider-dashboard",
          });

          return;
        }

        /*
         * =====================================================
         * CUSTOMER → CUSTOMER DASHBOARD
         * =====================================================
         */
        console.log("CUSTOMER LOGIN - NAVIGATING TO DASHBOARD");

        await navigate({
          to: "/dashboard",
        });

        return;
      }

      /*
       * =====================================================
       * CUSTOMER SIGN UP
       * =====================================================
       */
      await signUp({
        fullName: String(form.get("fullName")),
        mobile: String(form.get("mobile")),
        email: String(form.get("email")),
        password: String(form.get("password")),
        address: String(form.get("address")),
        city: String(form.get("city")),
        pincode: String(form.get("pincode")),
      });

      console.log("SIGNUP SUCCESS - NAVIGATING TO CUSTOMER DASHBOARD");

      /*
       * New registrations are customer accounts.
       */
      await navigate({
        to: "/dashboard",
      });
    } catch (caught) {
      console.error("AUTH ERROR:", caught);
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <section className="mt-8">
        <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>

        <p className="mt-2 max-w-[42ch] text-[15px] leading-relaxed text-ink-soft text-pretty">
          {mode === "login"
            ? "Log in with your email and password to see your requests."
            : "Tell us where you are in Dhule so we can match nearby providers."}
        </p>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-2 rounded-full bg-ink/5 p-1 ring-1 ring-border">
        {(["login", "signup"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => {
              setMode(option);
              setError(null);
            }}
            className={`min-h-11 rounded-full text-sm font-semibold transition-colors ${
              mode === option ? "bg-ink text-cream" : "text-ink-soft"
            }`}
          >
            {option === "login" ? "Log in" : "Sign up"}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="panel mt-4 space-y-4 rounded-[20px] p-5"
      >
        {mode === "signup" ? (
          <>
            <Field
              label="Full name"
              name="fullName"
              autoComplete="name"
            />

            <Field
              label="Mobile number"
              name="mobile"
              type="tel"
              inputMode="tel"
              placeholder="10-digit mobile"
              autoComplete="tel"
            />
          </>
        ) : null}

        <Field
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
        />

        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={
            mode === "login" ? "current-password" : "new-password"
          }
        />

        {mode === "login" ? (
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-terra transition-colors hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
        ) : null}

        {mode === "signup" ? (
          <>
            <Field
              label="Address"
              name="address"
              autoComplete="street-address"
            />

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="City"
                name="city"
                defaultValue={DEFAULT_CITY}
              />

              <Field
                label="Pincode"
                name="pincode"
                inputMode="numeric"
                placeholder="424001"
              />
            </div>
          </>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terra px-6 text-[15px] font-semibold text-cream ring-2 ring-terra-deep/40 transition-transform active:scale-[.97] disabled:opacity-60"
        >
          {busy
            ? "Please wait…"
            : mode === "login"
              ? "Log in"
              : "Create account"}

          <span aria-hidden="true">→</span>
        </button>

        {error ? (
          <FormMessage tone="error" message={error} />
        ) : null}
      </form>

      <Link
        to="/dashboard"
        className="mt-4 inline-flex text-sm font-semibold text-ink-soft transition-colors hover:text-terra"
      >
        Browse services →
      </Link>
    </Screen>
  );
}
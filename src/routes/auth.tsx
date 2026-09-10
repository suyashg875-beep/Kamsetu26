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
        content:
          "Create your KamSetu account and book home services in Dhule.",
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

/**
 * Convert provider profession into the service category slug
 * used by service_categories.
 */
function getProfessionCategorySlug(
  profession: string,
): string | null {
  switch (profession) {
    case "Plumber":
      return "plumbing";

    case "Electrician":
      return "electricity-issue";

    case "AC Technician":
      return "ac-repairing";

    case "Appliance Repair":
      return "cooler-repairing";

    case "Cleaning":
      return "cleaning";

    case "Carpenter":
      return "carpentry";

    case "Painter":
      return "painting";

    default:
      return null;
  }
}

function AuthPage() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "signup">("login");

  const [accountType, setAccountType] = useState<
    "customer" | "provider" | "admin"
  >("customer");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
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
          throw new Error(
            "Unable to identify the logged-in user.",
          );
        }

        console.log("AUTH USER:", user.id);

        const {
          data: profile,
          error: profileError,
        } = await supabase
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
        console.log(
          "SELECTED LOGIN TYPE:",
          accountType,
        );

        /*
         * =====================================================
         * ROLE VALIDATION
         * =====================================================
         *
         * The selected login type must match the
         * actual role stored in the database.
         */
        if (accountType !== profile.role) {
          await supabase.auth.signOut();

          if (profile.role === "admin") {
            throw new Error(
              "This account is registered as Admin. Please select Admin and try again.",
            );
          }

          if (profile.role === "provider") {
            throw new Error(
              "This account is registered as Service Provider. Please select Service Provider and try again.",
            );
          }

          throw new Error(
            "This account is registered as Customer. Please select Customer and try again.",
          );
        }

        /*
         * =====================================================
         * ADMIN → ADMIN VERIFICATION
         * =====================================================
         */
        if (profile.role === "admin") {
          console.log(
            "ADMIN LOGIN - NAVIGATING TO ADMIN VERIFICATION",
          );

          await navigate({
            to: "/admin-verification",
          });

          return;
        }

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
        console.log(
          "CUSTOMER LOGIN - NAVIGATING TO DASHBOARD",
        );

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
      if (accountType === "customer") {
        await signUp({
          fullName: String(form.get("fullName")),
          mobile: String(form.get("mobile")),
          email: String(form.get("email")),
          password: String(form.get("password")),
          address: String(form.get("address")),
          city: String(form.get("city")),
          pincode: String(form.get("pincode")),
        });

        console.log(
          "CUSTOMER SIGNUP SUCCESS - NAVIGATING TO DASHBOARD",
        );

        await navigate({
          to: "/dashboard",
        });

        return;
      }

      /*
       * =====================================================
       * SERVICE PROVIDER SIGN UP
       * =====================================================
       */

      const fullName = String(form.get("fullName"));
      const mobile = String(form.get("mobile"));
      const email = String(form.get("email"));
      const password = String(form.get("password"));
      const profession = String(form.get("profession"));
      const area = String(form.get("area"));
      const city = String(form.get("city"));

      const experienceYears = Number(
        form.get("experienceYears"),
      );

      const approximateCharge = Number(
        form.get("approximateCharge"),
      );

      if (
        !Number.isFinite(experienceYears) ||
        experienceYears < 0
      ) {
        throw new Error(
          "Please enter a valid number of experience years.",
        );
      }

      if (
        !Number.isFinite(approximateCharge) ||
        approximateCharge < 0
      ) {
        throw new Error(
          "Please enter a valid approximate charge.",
        );
      }

      console.log(
        "PROVIDER SIGNUP - CREATING AUTH ACCOUNT",
      );

      /*
       * Create Supabase Auth account.
       */
      const {
        data: authData,
        error: authError,
      } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) {
        throw new Error(
          `Unable to create provider account: ${authError.message}`,
        );
      }

      if (!authData.user) {
        throw new Error(
          "Provider account could not be created.",
        );
      }

      const authUserId = authData.user.id;

      console.log(
        "PROVIDER AUTH USER CREATED:",
        authUserId,
      );

      /*
       * =====================================================
       * COMMON PROFILE
       * =====================================================
       */

      const {
        error: profileInsertError,
      } = await supabase
        .from("profiles")
        .upsert(
          {
            id: authUserId,
            full_name: fullName,
            phone: mobile,
            address: area,
            city,
            pincode: "",
            role: "provider",
          },
          {
            onConflict: "id",
          },
        );

      if (profileInsertError) {
        throw new Error(
          `Unable to create provider profile: ${profileInsertError.message}`,
        );
      }

      /*
       * =====================================================
       * SERVICE PROVIDER PROFILE
       * =====================================================
       *
       * New providers start as pending.
       * Admin verification changes this to verified.
       */

      const {
        data: provider,
        error: providerInsertError,
      } = await supabase
        .from("service_providers")
        .insert({
          auth_user_id: authUserId,
          full_name: fullName,
          phone: mobile,
          profession,
          area,
          city,
          experience_years: experienceYears,
          approximate_charge: approximateCharge,
          is_available: true,
          verification_status: "pending",
          rating: null,
          completed_jobs: 0,
          profile_image_url: null,
        })
        .select("id")
        .single();

      if (providerInsertError) {
        throw new Error(
          `Unable to create service provider profile: ${providerInsertError.message}`,
        );
      }

      if (!provider) {
        throw new Error(
          "Service provider profile could not be created.",
        );
      }

      console.log(
        "SERVICE PROVIDER CREATED:",
        provider.id,
      );

      /*
       * =====================================================
       * AUTOMATIC PROVIDER → SERVICE MAPPING
       * =====================================================
       */

      const categorySlug =
        getProfessionCategorySlug(profession);

      if (categorySlug) {
        console.log(
          "LOOKING FOR SERVICE CATEGORY:",
          categorySlug,
        );

        const {
          data: category,
          error: categoryError,
        } = await supabase
          .from("service_categories")
          .select("id, slug")
          .eq("slug", categorySlug)
          .eq("is_active", true)
          .maybeSingle();

        if (categoryError) {
          throw new Error(
            `Unable to find provider service category: ${categoryError.message}`,
          );
        }

        if (category) {
          const {
            data: problems,
            error: problemsError,
          } = await supabase
            .from("service_problems")
            .select("id")
            .eq("category_id", category.id)
            .eq("is_active", true);

          if (problemsError) {
            throw new Error(
              `Unable to load provider service problems: ${problemsError.message}`,
            );
          }

          if (
            problems &&
            problems.length > 0
          ) {
            const providerServices =
              problems.map((problem) => ({
                provider_id: provider.id,
                problem_id: problem.id,
              }));

            const {
              error: providerServicesError,
            } = await supabase
              .from("provider_services")
              .insert(providerServices);

            if (providerServicesError) {
              throw new Error(
                `Unable to connect provider with services: ${providerServicesError.message}`,
              );
            }

            console.log(
              "PROVIDER SERVICES CREATED:",
              providerServices.length,
            );
          } else {
            console.log(
              "NO ACTIVE SERVICE PROBLEMS FOUND FOR:",
              profession,
            );
          }
        } else {
          console.log(
            "NO SERVICE CATEGORY MAPPING FOUND FOR:",
            profession,
          );
        }
      } else {
        console.log(
          "PROFESSION DOES NOT HAVE A CATEGORY MAPPING YET:",
          profession,
        );
      }

      console.log(
        "PROVIDER SIGNUP SUCCESS:",
        authUserId,
      );

      /*
       * If email confirmation is enabled in Supabase,
       * the user may need to confirm their email first.
       */
      if (!authData.session) {
        setError(
          "Provider account created successfully. Please verify your email, then log in.",
        );

        setMode("login");
        setAccountType("provider");

        return;
      }

      /*
       * Provider account is created.
       * Go to provider dashboard.
       */
      await navigate({
        to: "/provider-dashboard",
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
          {mode === "login"
            ? "Welcome back"
            : accountType === "provider"
              ? "Join KamSetu as a provider"
              : "Create your account"}
        </h1>

        <p className="mt-2 max-w-[42ch] text-[15px] leading-relaxed text-ink-soft text-pretty">
          {mode === "login"
            ? "Log in with your email and password to continue to your KamSetu dashboard."
            : accountType === "provider"
              ? "Create your service provider profile and offer your services to customers in Dhule."
              : "Tell us where you are in Dhule so we can match nearby providers."}
        </p>
      </section>

      {/* Login / Signup */}
      <div className="mt-5 grid grid-cols-2 gap-2 rounded-full bg-ink/5 p-1 ring-1 ring-border">
        {(["login", "signup"] as const).map(
          (option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setMode(option);
                setError(null);

                /*
                 * Admin is available only during login.
                 * When switching to signup, automatically
                 * return to Customer.
                 */
                if (option === "signup") {
                  setAccountType("customer");
                }
              }}
              className={`min-h-11 rounded-full text-sm font-semibold transition-colors ${
                mode === option
                  ? "bg-ink text-cream"
                  : "text-ink-soft"
              }`}
            >
              {option === "login"
                ? "Log in"
                : "Sign up"}
            </button>
          ),
        )}
      </div>

      {/* Account Type */}
      <div
        className={`mt-4 grid gap-3 ${
          mode === "login"
            ? "grid-cols-3"
            : "grid-cols-2"
        }`}
      >
        {/* Customer */}
        <button
          type="button"
          onClick={() => {
            setAccountType("customer");
            setError(null);
          }}
          className={`rounded-2xl border p-4 text-left transition-all ${
            accountType === "customer"
              ? "border-terra bg-terra/10 ring-2 ring-terra/20"
              : "border-border bg-card hover:bg-ink/5"
          }`}
        >
          <div className="text-2xl">
            👤
          </div>

          <p className="mt-2 text-sm font-bold text-ink">
            Customer
          </p>

          <p className="mt-1 text-xs text-ink-soft">
            {mode === "login"
              ? "Book home services"
              : "Book home services"}
          </p>
        </button>

        {/* Service Provider */}
        <button
          type="button"
          onClick={() => {
            setAccountType("provider");
            setError(null);
          }}
          className={`rounded-2xl border p-4 text-left transition-all ${
            accountType === "provider"
              ? "border-terra bg-terra/10 ring-2 ring-terra/20"
              : "border-border bg-card hover:bg-ink/5"
          }`}
        >
          <div className="text-2xl">
            🔧
          </div>

          <p className="mt-2 text-sm font-bold text-ink">
            Service Provider
          </p>

          <p className="mt-1 text-xs text-ink-soft">
            {mode === "login"
              ? "Manage your services"
              : "Offer your services"}
          </p>
        </button>

        {/* Admin — LOGIN ONLY */}
        {mode === "login" ? (
          <button
            type="button"
            onClick={() => {
              setAccountType("admin");
              setError(null);
            }}
            className={`rounded-2xl border p-4 text-left transition-all ${
              accountType === "admin"
                ? "border-terra bg-terra/10 ring-2 ring-terra/20"
                : "border-border bg-card hover:bg-ink/5"
            }`}
          >
            <div className="text-2xl">
              🛡️
            </div>

            <p className="mt-2 text-sm font-bold text-ink">
              Admin
            </p>

            <p className="mt-1 text-xs text-ink-soft">
              Verify providers
            </p>
          </button>
        ) : null}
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
            mode === "login"
              ? "current-password"
              : "new-password"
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

        {mode === "signup" &&
        accountType === "customer" ? (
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

        {mode === "signup" &&
        accountType === "provider" ? (
          <>
            {/* Profession */}
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                Profession
              </span>

              <select
                name="profession"
                required
                className={fieldClass}
                defaultValue=""
              >
                <option
                  value=""
                  disabled
                >
                  Select your profession
                </option>

                <option value="Electrician">
                  Electrician
                </option>

                <option value="Plumber">
                  Plumber
                </option>

                <option value="Carpenter">
                  Carpenter
                </option>

                <option value="Painter">
                  Painter
                </option>

                <option value="AC Technician">
                  AC Technician
                </option>

                <option value="Appliance Repair">
                  Appliance Repair
                </option>

                <option value="Cleaning">
                  Cleaning
                </option>

                <option value="Other">
                  Other
                </option>
              </select>
            </label>

            <Field
              label="Service area"
              name="area"
              placeholder="e.g. Nagao Bari"
              autoComplete="address-line1"
            />

            <Field
              label="City"
              name="city"
              defaultValue={DEFAULT_CITY}
            />

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Experience"
                name="experienceYears"
                type="number"
                inputMode="numeric"
                placeholder="Years"
              />

              <Field
                label="Approx. charge"
                name="approximateCharge"
                type="number"
                inputMode="numeric"
                placeholder="₹ per service"
              />
            </div>

            <div className="rounded-2xl bg-terra/10 p-4 ring-1 ring-terra/20">
              <p className="text-sm font-semibold text-ink">
                🔐 Provider verification
              </p>

              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                Your provider profile will be
                submitted for verification. Once
                verified, customers can find your
                services on KamSetu.
              </p>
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
              ? accountType === "admin"
                ? "Admin Login"
                : accountType === "provider"
                  ? "Provider Login"
                  : "Customer Login"
              : accountType === "provider"
                ? "Create provider account"
                : "Create account"}

          <span aria-hidden="true">
            →
          </span>
        </button>

        {error ? (
          <FormMessage
            tone={
              error.includes(
                "created successfully",
              )
                ? "info"
                : "error"
            }
            message={error}
          />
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
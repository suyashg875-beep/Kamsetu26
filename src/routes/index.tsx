import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { CategoryGrid } from "@/components/kamsetu/CategoryCard";
import { Screen, SectionHeading } from "@/components/kamsetu/Screen";
import { useAuth } from "@/lib/kamsetu/auth";
import { categoriesQuery } from "@/lib/kamsetu/queries";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "./__root";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KamSetu — Home Services in Dhule, Maharashtra" },
      {
        name: "description",
        content:
          "Book verified plumbers, electricians, AC, fan and cooler technicians across Dhule. Pick your problem, see who is nearby, and request a visit.",
      },
      { property: "og:title", content: "KamSetu — Home Services in Dhule" },
      {
        property: "og:description",
        content:
          "Verified local plumbers, electricians and appliance technicians in Dhule, Maharashtra.",
      },
    ],
  }),

  loader: ({ context }) =>
    context.queryClient.ensureQueryData(categoriesQuery()),

  component: Home,
});

function Home() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const { language } = useLanguage();

  const { data: categories } = useSuspenseQuery(categoriesQuery());

  useEffect(() => {
    async function redirectLoggedInUser() {
      if (status !== "signed-in") {
        return;
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError || !profile) {
        return;
      }

      if (profile.role === "provider") {
        await navigate({ to: "/provider-dashboard" });
        return;
      }

      await navigate({ to: "/dashboard" });
    }

    redirectLoggedInUser();
  }, [status, navigate]);

  /* ================================
     LOGGED-IN USER LOADING
     ================================ */

  if (status === "signed-in") {
    return (
      <Screen>
        <section className="mt-8">
          <p className="text-sm font-medium text-ink-soft">
            {language === "en"
              ? "Loading your dashboard..."
              : "तुमचे डॅशबोर्ड लोड होत आहे..."}
          </p>
        </section>
      </Screen>
    );
  }

  /* ================================
     GUEST HOME PAGE
     ================================ */

  return (
    <Screen>
      <section className="mt-8">
        <p className="text-sm font-medium text-ink-soft">
          {language === "en" ? "Namaste, guest" : "नमस्ते, पाहुणे"}
        </p>

        <h1 className="mt-1 max-w-[26ch] font-display text-4xl font-extrabold leading-tight tracking-tight text-ink text-balance">
          {language === "en"
            ? "Aapke kaam ke liye, bharose ke log."
            : "तुमच्या कामासाठी, विश्वासू लोक."}
        </h1>

        <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-ink-soft text-pretty">
          {language === "en"
            ? "Dhule ke aas-paas ke verified plumbers, electricians aur technician — ek hi jagah par."
            : "धुळ्याच्या आसपासचे verified plumbers, electricians आणि technicians — एकाच ठिकाणी."}
        </p>
      </section>

      <Link
        to="/auth"
        className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-terra px-6 py-3 text-[15px] font-semibold text-cream ring-2 ring-terra-deep/40 transition-transform active:scale-[.97]"
      >
        {language === "en" ? "Sign in to book" : "बुक करण्यासाठी लॉगिन करा"}

        <span aria-hidden="true" className="shrink-0">
          →
        </span>
      </Link>

      <p className="mt-2 text-xs text-ink-soft">
        {language === "en"
          ? "New here? Create account in under a minute."
          : "नवीन आहात? एका मिनिटापेक्षा कमी वेळात खाते तयार करा."}
      </p>

      <section className="mt-10">
        <SectionHeading
          title={language === "en" ? "Services" : "सेवा"}
          meta={
            language === "en"
              ? `${categories.length} categories`
              : `${categories.length} सेवा`
          }
        />

        <CategoryGrid categories={categories} />
      </section>
    </Screen>
  );
}
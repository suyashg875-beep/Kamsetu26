import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Screen } from "@/components/kamsetu/Screen";
import { FormMessage } from "@/components/kamsetu/StateBlocks";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password — KamSetu Dhule" },
      {
        name: "description",
        content: "Reset your KamSetu account password.",
      },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);
    setMessage(null);
    setBusy(true);

    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });

      if (resetError) {
        throw resetError;
      }

      setMessage(
        "If an account exists with this email, a password reset link has been sent.",
      );
    } catch (caught) {
      console.error("Password reset error:", caught);

      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to send the password reset email.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <section className="mt-8">
        <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          Forgot Password?
        </h1>

        <p className="mt-2 max-w-[42ch] text-[15px] leading-relaxed text-ink-soft">
          Enter your registered email address and we&apos;ll send you a link to
          reset your password.
        </p>
      </section>

      <form
        onSubmit={handleSubmit}
        className="panel mt-5 space-y-4 rounded-[20px] p-5"
      >
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
            Email
          </span>

          <input
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            autoComplete="email"
            required
            className="mt-1 w-full min-h-12 rounded-2xl bg-card/80 px-4 text-[15px] text-ink ring-1 ring-border outline-none placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
          />
        </label>

        <button
          type="submit"
          disabled={busy}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terra px-6 text-[15px] font-semibold text-cream ring-2 ring-terra-deep/40 transition-transform active:scale-[.97] disabled:opacity-60"
        >
          {busy ? "Sending…" : "Send Reset Link"}
          <span aria-hidden="true">→</span>
        </button>

        {message ? <FormMessage tone="success" message={message} /> : null}

        {error ? <FormMessage tone="error" message={error} /> : null}
      </form>

      <button
        type="button"
        onClick={() => void navigate({ to: "/auth" })}
        className="mt-4 inline-flex text-sm font-semibold text-ink-soft transition-colors hover:text-terra"
      >
        ← Back to Login
      </button>

      <Link
        to="/"
        className="mt-4 block text-sm font-semibold text-ink-soft transition-colors hover:text-terra"
      >
        Go to Home →
      </Link>
    </Screen>
  );
}
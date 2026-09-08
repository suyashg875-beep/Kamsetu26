import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Screen } from "@/components/kamsetu/Screen";
import { FormMessage } from "@/components/kamsetu/StateBlocks";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Password — KamSetu Dhule" },
      {
        name: "description",
        content: "Create a new password for your KamSetu account.",
      },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);
    setMessage(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        throw updateError;
      }

      setMessage("Your password has been updated successfully.");

      setPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        void navigate({ to: "/auth" });
      }, 1500);
    } catch (caught) {
      console.error("Password update error:", caught);

      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to update your password.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <section className="mt-8">
        <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          Reset Password
        </h1>

        <p className="mt-2 max-w-[42ch] text-[15px] leading-relaxed text-ink-soft">
          Create a new password for your KamSetu account.
        </p>
      </section>

      <form
        method="post"
        onSubmit={handleSubmit}
        className="panel mt-5 space-y-4 rounded-[20px] p-5"
      >
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
            New Password
          </span>

          <input
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter new password"
            autoComplete="new-password"
            required
            minLength={6}
            className="mt-1 w-full min-h-12 rounded-2xl bg-card/80 px-4 text-[15px] text-ink ring-1 ring-border outline-none placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
            Confirm Password
          </span>

          <input
            name="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Enter password again"
            autoComplete="new-password"
            required
            minLength={6}
            className="mt-1 w-full min-h-12 rounded-2xl bg-card/80 px-4 text-[15px] text-ink ring-1 ring-border outline-none placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
          />
        </label>

        <button
          type="submit"
          disabled={busy}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terra px-6 text-[15px] font-semibold text-cream ring-2 ring-terra-deep/40 transition-transform active:scale-[.97] disabled:opacity-60"
        >
          {busy ? "Updating…" : "Update Password"}
          <span aria-hidden="true">→</span>
        </button>

        {message ? <FormMessage tone="success" message={message} /> : null}

        {error ? <FormMessage tone="error" message={error} /> : null}
      </form>

      <Link
        to="/auth"
        className="mt-4 inline-flex text-sm font-semibold text-ink-soft transition-colors hover:text-terra"
      >
        ← Back to Login
      </Link>
    </Screen>
  );
}
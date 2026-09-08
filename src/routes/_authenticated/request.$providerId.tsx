import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { BackLink, Screen, SectionHeading } from "@/components/kamsetu/Screen";
import { FormMessage, NoticeBlock } from "@/components/kamsetu/StateBlocks";
import { useAuth } from "@/lib/kamsetu/auth";
import { describeError } from "@/lib/kamsetu/backend";
import { findCategory, findProblem } from "@/lib/kamsetu/catalog";
import { createServiceRequest } from "@/lib/kamsetu/queries";
import type { PaymentMethod } from "@/lib/kamsetu/types";

type RequestSearch = { category: string; problem: string };

export const Route = createFileRoute("/_authenticated/request/$providerId")({
  validateSearch: (search: Record<string, unknown>): RequestSearch => ({
    category: typeof search["category"] === "string" ? search["category"] : "",
    problem: typeof search["problem"] === "string" ? search["problem"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Request a service — KamSetu Dhule" },
      {
        name: "description",
        content:
          "Confirm your address, choose how you want to pay, and send your service request to the provider.",
      },
      { property: "og:title", content: "Request a service — KamSetu" },
      {
        property: "og:description",
        content:
          "Confirm your address and payment method, then send the request.",
      },
    ],
  }),
  component: RequestPage,
  errorComponent: () => (
    <Screen>
      <NoticeBlock
        title="Couldn't open this request"
        body="Please go back and try again."
      />
      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  ),
});

const PAYMENT_OPTIONS: {
  value: PaymentMethod;
  label: string;
  hint: string;
}[] = [
  {
    value: "cash",
    label: "Cash on visit",
    hint: "Pay the provider directly",
  },
  {
    value: "upi",
    label: "UPI",
    hint: "Pay by UPI after the work",
  },
  {
    value: "card",
    label: "Card",
    hint: "Debit or credit card",
  },
];

function RequestPage() {
  const { providerId } = Route.useParams();
  const { category, problem } = Route.useSearch();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const categoryRow = findCategory(category);
  const problemRow = findProblem(category, problem);

  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);
    setBusy(true);

    const form = new FormData(event.currentTarget);

    try {
      await createServiceRequest({
        providerId,
        categorySlug: category,
        problemSlug: problem,
        address: String(form.get("address")),
        paymentMethod: payment,
        notes: String(form.get("notes") ?? ""),
      });

      // Request successfully created → go to customer dashboard
      await navigate({ to: "/dashboard" });
    } catch (caught) {
      setError(describeError(caught));
      setBusy(false);
    }
  }

  return (
    <Screen>
      <section className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terra">
          {categoryRow?.name ?? "Service"}
        </p>

        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          Request service
        </h1>

        {problemRow ? (
          <p className="mt-2 text-[15px] text-ink-soft">{problemRow.name}</p>
        ) : null}
      </section>

      <form onSubmit={handleSubmit} className="mt-8">
        <SectionHeading title="Where should they come?" />

        <div className="panel mt-4 space-y-4 rounded-[20px] p-5">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Address
            </span>

            <textarea
              name="address"
              required
              rows={3}
              defaultValue={profile?.address ?? ""}
              placeholder="House / street / landmark, Dhule"
              className="mt-1 w-full rounded-2xl bg-card/80 px-4 py-3 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Notes (optional)
            </span>

            <input
              name="notes"
              placeholder="Anything the provider should know"
              className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
            />
          </label>
        </div>

        <div className="mt-8">
          <SectionHeading title="Payment method" />

          <div className="mt-4 space-y-3">
            {PAYMENT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setPayment(option.value)}
                aria-pressed={payment === option.value}
                className={`flex min-h-16 w-full items-center gap-3 rounded-[18px] p-4 text-left transition-transform active:scale-[.98] ${
                  payment === option.value
                    ? "bg-ink text-cream ring-2 ring-terra"
                    : "panel text-ink"
                }`}
              >
                <span className="flex-1">
                  <span className="block font-display text-base font-bold">
                    {option.label}
                  </span>

                  <span
                    className={`block text-xs ${
                      payment === option.value
                        ? "text-cream/70"
                        : "text-ink-soft"
                    }`}
                  >
                    {option.hint}
                  </span>
                </span>

                <span aria-hidden="true">
                  {payment === option.value ? "✓" : "○"}
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terra px-6 text-[15px] font-semibold text-cream ring-2 ring-terra-deep/40 transition-transform active:scale-[.97] disabled:opacity-60"
        >
          {busy ? "Sending…" : "Send request"}
          <span aria-hidden="true">→</span>
        </button>

        {error ? <FormMessage tone="error" message={error} /> : null}
      </form>

      <BackLink
        to="/provider/$providerId"
        params={{ providerId }}
        search={{ category, problem }}
        label="Back to provider"
      />
    </Screen>
  );
}
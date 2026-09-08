import { Link } from "@tanstack/react-router";

import { Chip } from "@/components/kamsetu/StateBlocks";
import { formatInr } from "@/lib/kamsetu/catalog";
import type { ServiceProvider } from "@/lib/kamsetu/types";

export function ProviderCard({
  provider,
  category,
  problem,
}: {
  provider: ServiceProvider;
  category: string;
  problem: string;
}) {
  const isAvailable = provider.isAvailable === true;

  return (
    <article className="panel-solid mt-3 rounded-[20px] p-5">
      <div className="flex items-start gap-4">
        {provider.photoUrl ? (
          <img
            src={provider.photoUrl}
            alt={provider.name}
            className="size-16 shrink-0 rounded-xl object-cover ring-1 ring-border"
          />
        ) : (
          <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-ink/5 font-display text-xl font-bold text-ink-soft ring-1 ring-border">
            {provider.name.charAt(0)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-display text-base font-bold text-ink">
              {provider.name}
            </h3>

            {provider.isVerified ? (
              <Chip tone="jewel">✓ Verified</Chip>
            ) : null}
          </div>

          <p className="mt-0.5 text-sm text-ink-soft">
            {provider.profession} · {provider.experienceYears} yrs exp
          </p>

          <p className="mt-1 text-sm text-ink-soft">
            {provider.area}, {provider.city}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="font-display text-xl font-extrabold tracking-tight text-ink">
            {formatInr(provider.approxCharge)}
          </p>

          <p className="text-[11px] text-ink-soft">approx.</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {provider.rating !== null ? (
          <Chip tone="saffron">★ {provider.rating}</Chip>
        ) : null}

        {isAvailable ? (
          <Chip tone="jewel">🟢 Available</Chip>
        ) : (
          <Chip tone="saffron">🔴 In Working</Chip>
        )}

        <Chip>{provider.city}</Chip>
      </div>

      <div className="mt-4 flex gap-2">
        {provider.phone ? (
          <a
            href={`tel:${provider.phone}`}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-ink px-3 text-sm font-semibold text-cream ring-1 ring-card/20 transition-transform active:scale-[.97]"
          >
            <span aria-hidden="true">📞</span>
            Call provider
          </a>
        ) : null}

        {isAvailable ? (
          <Link
            to="/provider/$providerId"
            params={{ providerId: provider.id }}
            search={{ category, problem }}
            className="flex min-h-12 flex-[1.3] items-center justify-center gap-2 rounded-[14px] bg-terra px-3 text-sm font-semibold text-cream ring-2 ring-terra-deep/50 transition-transform active:scale-[.97]"
          >
            View &amp; request <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="flex min-h-12 flex-[1.3] cursor-not-allowed items-center justify-center gap-2 rounded-[14px] bg-ink/10 px-3 text-sm font-semibold text-ink-soft"
          >
            🔴 In Working
          </button>
        )}
      </div>
    </article>
  );
}
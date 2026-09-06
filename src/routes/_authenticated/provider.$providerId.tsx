import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { BackLink, Screen } from "@/components/kamsetu/Screen";
import { CardSkeleton, Chip, NoticeBlock } from "@/components/kamsetu/StateBlocks";
import { describeError } from "@/lib/kamsetu/backend";
import { findProblem, formatInr } from "@/lib/kamsetu/catalog";
import { providerQuery } from "@/lib/kamsetu/queries";

type ProviderSearch = { category: string; problem: string };

export const Route = createFileRoute("/_authenticated/provider/$providerId")({
  validateSearch: (search: Record<string, unknown>): ProviderSearch => ({
    category: typeof search["category"] === "string" ? search["category"] : "",
    problem: typeof search["problem"] === "string" ? search["problem"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Provider details — KamSetu Dhule" },
      {
        name: "description",
        content:
          "See a provider's experience, area, availability, rating and approximate charge before you call or request a visit.",
      },
      { property: "og:title", content: "Provider details — KamSetu" },
      {
        property: "og:description",
        content: "Experience, availability, rating and approximate charge in ₹.",
      },
    ],
  }),
  component: ProviderDetail,
  errorComponent: () => (
    <Screen>
      <NoticeBlock
        title="Couldn't load this provider"
        body="Please go back and try again."
      />
      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  ),
});

function ProviderDetail() {
  const { providerId } = Route.useParams();
  const { category, problem } = Route.useSearch();
  const problemRow = findProblem(category, problem);
  const { data: provider, isPending, isError, error, refetch } = useQuery(
    providerQuery(providerId),
  );

  return (
    <Screen>
      <section className="mt-8">
        {problemRow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terra">
            {problemRow.name}
          </p>
        ) : null}
        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          Provider details
        </h1>
      </section>

      {isPending ? <CardSkeleton /> : null}

      {isError ? (
        <NoticeBlock
          title="Details can't be shown yet"
          body={describeError(error)}
          action={
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream ring-1 ring-card/20 transition-transform active:scale-[.97]"
            >
              Try again
            </button>
          }
        />
      ) : null}

      {provider ? (
        <>
          <article className="panel-solid mt-4 rounded-[20px] p-5">
            <div className="flex items-start gap-4">
              {provider.photoUrl ? (
                <img
                  src={provider.photoUrl}
                  alt={provider.name}
                  className="size-20 shrink-0 rounded-2xl object-cover ring-1 ring-border"
                />
              ) : (
                <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-ink/5 font-display text-2xl font-bold text-ink-soft ring-1 ring-border">
                  {provider.name.charAt(0)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-lg font-bold text-ink">
                    {provider.name}
                  </h2>
                  {provider.isVerified ? <Chip tone="jewel">✓ Verified</Chip> : null}
                </div>
                <p className="mt-1 text-sm text-ink-soft">{provider.profession}</p>
                <p className="text-sm text-ink-soft">
                  {provider.area}, {provider.city}
                </p>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-5">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  Experience
                </dt>
                <dd className="mt-1 font-display text-base font-bold text-ink">
                  {provider.experienceYears} years
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  Availability
                </dt>
                <dd className="mt-1 font-display text-base font-bold text-ink">
                  {provider.availability}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  Approx. charge
                </dt>
                <dd className="mt-1 font-display text-base font-bold text-ink">
                  {formatInr(provider.approxCharge)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  Rating
                </dt>
                <dd className="mt-1 font-display text-base font-bold text-ink">
                  {provider.rating !== null ? `★ ${provider.rating}` : "Not rated yet"}
                </dd>
              </div>
            </dl>
          </article>

          <div className="fixed inset-x-0 bottom-0 z-10">
            <div className="mx-auto max-w-[480px] px-4 pb-4 sm:max-w-[560px]">
              <div className="flex items-center gap-3 rounded-[20px] bg-ink/92 p-3 ring-1 ring-card/15 backdrop-blur-md">
                <div className="shrink-0 pl-1">
                  <p className="text-[11px] font-medium text-cream/70">{provider.name}</p>
                  <p className="font-display text-base font-extrabold text-cream">
                    {formatInr(provider.approxCharge)}{" "}
                    <span className="text-xs font-medium text-cream/60">approx.</span>
                  </p>
                </div>
                <div className="flex min-w-0 flex-1 gap-2">
                  {provider.phone ? (
                    <a
                      href={`tel:${provider.phone}`}
                      className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-cream/15 px-3 text-sm font-semibold text-cream ring-1 ring-cream/25 transition-transform active:scale-[.97]"
                    >
                      <span aria-hidden="true">📞</span> Call
                    </a>
                  ) : null}
                  <Link
                    to="/request/$providerId"
                    params={{ providerId }}
                    search={{ category, problem }}
                    className="flex min-h-12 flex-[1.3] items-center justify-center gap-2 rounded-[14px] bg-terra px-3 text-sm font-semibold text-cream ring-2 ring-terra-deep/50 transition-transform active:scale-[.97]"
                  >
                    Request <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}

      {category && problem ? (
        <BackLink
          to="/providers/$category/$problem"
          params={{ category, problem }}
          label="Back to providers"
        />
      ) : (
        <BackLink to="/dashboard" label="Back to services" />
      )}
    </Screen>
  );
}

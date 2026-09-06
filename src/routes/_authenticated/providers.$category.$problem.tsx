import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { ProviderCard } from "@/components/kamsetu/ProviderCard";
import { BackLink, Screen, SectionHeading } from "@/components/kamsetu/Screen";
import { LoadingList, NoticeBlock } from "@/components/kamsetu/StateBlocks";
import { describeError } from "@/lib/kamsetu/backend";
import { DEFAULT_CITY, findCategory, findProblem } from "@/lib/kamsetu/catalog";
import { providersQuery } from "@/lib/kamsetu/queries";

export const Route = createFileRoute("/_authenticated/providers/$category/$problem")({
  head: ({ params }) => {
    const problem = findProblem(params.category, params.problem);
    const title = problem
      ? `${problem.name} — providers in Dhule | KamSetu`
      : "Providers in Dhule — KamSetu";
    const description = problem
      ? `Verified providers in Dhule available for ${problem.name.toLowerCase()}, with experience, availability and approximate charges in ₹.`
      : "Verified home-service providers in Dhule with charges in ₹.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  loader: ({ params }) => {
    if (!findProblem(params.category, params.problem)) throw notFound();
  },
  component: ProviderResults,
  notFoundComponent: () => (
    <Screen>
      <NoticeBlock
        title="Problem not found"
        body="This problem is not listed under the chosen service."
      />
      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  ),
  errorComponent: () => (
    <Screen>
      <NoticeBlock title="Couldn't load providers" body="Please try again in a moment." />
      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  ),
});

function ProviderResults() {
  const { category: categorySlug, problem: problemSlug } = Route.useParams();
  const category = findCategory(categorySlug);
  const problem = findProblem(categorySlug, problemSlug);
  const { data, isPending, isError, error, refetch } = useQuery(
    providersQuery(categorySlug, problemSlug),
  );

  const providers = data ?? [];

  return (
    <Screen>
      <section className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terra">
          {category?.name}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          {problem?.name}
        </h1>
        <p className="mt-2 text-[15px] text-ink-soft">Providers in {DEFAULT_CITY}</p>
      </section>

      <section className="mt-8">
        <SectionHeading
          title="Matching providers"
          meta={isPending || isError ? undefined : `${providers.length} found`}
        />

        {isPending ? <LoadingList count={3} /> : null}

        {isError ? (
          <NoticeBlock
            title="Providers can't be shown yet"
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

        {!isPending && !isError && providers.length === 0 ? (
          <NoticeBlock
            title={`No providers for ${problem?.name}`}
            body={`No one is listed for this problem in ${DEFAULT_CITY} right now. Try a nearby problem or check again later.`}
          />
        ) : null}

        {providers.map((provider) => (
          <ProviderCard
            key={provider.id}
            provider={provider}
            category={categorySlug}
            problem={problemSlug}
          />
        ))}
      </section>

      <BackLink to="/services/$category" label="Back to problems" />
    </Screen>
  );
}

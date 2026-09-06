import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { BackLink, Screen, SectionHeading } from "@/components/kamsetu/Screen";
import { NoticeBlock } from "@/components/kamsetu/StateBlocks";
import { findCategory } from "@/lib/kamsetu/catalog";
import { problemsQuery } from "@/lib/kamsetu/queries";

export const Route = createFileRoute("/_authenticated/services/$category")({
  head: ({ params }) => {
    const category = findCategory(params.category);
    const title = category ? `${category.name} in Dhule — KamSetu` : "Service — KamSetu";
    const description = category
      ? `Pick the exact ${category.name.toLowerCase()} problem you are facing and see matching providers in Dhule.`
      : "Pick your problem and see matching providers in Dhule.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  loader: async ({ context, params }) => {
    if (!findCategory(params.category)) throw notFound();
    await context.queryClient.ensureQueryData(problemsQuery(params.category));
  },
  component: ProblemList,
  notFoundComponent: () => (
    <Screen>
      <NoticeBlock
        title="Service not found"
        body="This service is not part of KamSetu yet. Go back and pick another one."
      />
      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  ),
  errorComponent: () => (
    <Screen>
      <NoticeBlock
        title="Couldn't load this service"
        body="Please try again in a moment."
      />
      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  ),
});

function ProblemList() {
  const { category: categorySlug } = Route.useParams();
  const { data: problems } = useSuspenseQuery(problemsQuery(categorySlug));
  const category = findCategory(categorySlug);

  return (
    <Screen>
      <section className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terra">
          {category?.name}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          What is the problem?
        </h1>
        <p className="mt-2 text-[15px] text-ink-soft">
          Choose the closest match — providers are shown for it.
        </p>
      </section>

      <section className="mt-8">
        <SectionHeading title="Problems" meta={`${problems.length} listed`} />
        <div className="mt-4 space-y-3">
          {problems.map((problem) => (
            <Link
              key={problem.slug}
              to="/providers/$category/$problem"
              params={{ category: categorySlug, problem: problem.slug }}
              className="panel flex min-h-14 items-center gap-3 rounded-[18px] px-4 py-3 transition-transform active:scale-[.98]"
            >
              <span className="flex-1 font-display text-base font-bold text-ink">
                {problem.name}
              </span>
              <span aria-hidden="true" className="text-ink-soft">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  );
}

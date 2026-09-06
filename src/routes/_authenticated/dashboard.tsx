import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { CategoryGrid } from "@/components/kamsetu/CategoryCard";
import { Screen, SectionHeading } from "@/components/kamsetu/Screen";
import { useAuth } from "@/lib/kamsetu/auth";
import { categoriesQuery } from "@/lib/kamsetu/queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Your dashboard — KamSetu Dhule" },
      {
        name: "description",
        content:
          "Choose a home service, pick the exact problem and see matching providers in Dhule.",
      },
      { property: "og:title", content: "Your KamSetu dashboard" },
      {
        property: "og:description",
        content: "Pick a service and find verified providers near you in Dhule.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(categoriesQuery()),
  component: Dashboard,
});

function Dashboard() {
  const { data: categories } = useSuspenseQuery(categoriesQuery());
  const { profile } = useAuth();

  return (
    <Screen>
      <section className="mt-8">
        <p className="text-sm font-medium text-ink-soft">
          Namaste{profile ? `, ${profile.fullName.split(" ")[0]}` : ""}
        </p>
        <h1 className="mt-1 max-w-[24ch] font-display text-3xl font-extrabold leading-tight tracking-tight text-ink text-balance">
          Kya theek karwana hai aaj?
        </h1>
      </section>

      <section className="mt-8">
        <SectionHeading title="Services" meta={`${categories.length} categories`} />
        <CategoryGrid categories={categories} />
      </section>

      <Link
        to="/requests"
        className="panel mt-6 flex min-h-16 items-center gap-3 rounded-[18px] p-4 transition-transform active:scale-[.98]"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-saffron/20 text-lg text-terra-deep">
          📋
        </span>
        <span className="flex-1">
          <span className="block font-display text-base font-bold text-ink">My requests</span>
          <span className="block text-xs text-ink-soft">Track visits and payments</span>
        </span>
        <span aria-hidden="true" className="text-ink-soft">
          →
        </span>
      </Link>
    </Screen>
  );
}

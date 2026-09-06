import { Link } from "@tanstack/react-router";

import type { ServiceCategory } from "@/lib/kamsetu/types";

const accentText = {
  terra: "text-terra",
  jewel: "text-jewel",
  saffron: "text-saffron",
  ink: "text-ink",
  "terra-deep": "text-terra-deep",
} as const;

export function CategoryCard({ category }: { category: ServiceCategory }) {
  return (
    <Link
      to="/services/$category"
      params={{ category: category.slug }}
      className="panel group flex min-h-[132px] flex-col justify-between rounded-[18px] p-4 transition-transform active:scale-[.98]"
    >
      <span
        className={`text-xs font-semibold uppercase tracking-[0.12em] ${accentText[category.accent]}`}
      >
        {category.name}
      </span>
      <span className="font-display text-base font-bold text-ink">{category.tagline}</span>
    </Link>
  );
}

export function CategoryGrid({ categories }: { categories: ServiceCategory[] }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      {categories.map((category) => (
        <CategoryCard key={category.slug} category={category} />
      ))}
      <div className="flex min-h-[132px] flex-col justify-between rounded-[18px] border-2 border-dashed border-ink/20 p-4">
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
          More soon
        </span>
        <span className="font-display text-base font-bold text-ink-soft/70">
          Solar &amp; more
        </span>
      </div>
    </div>
  );
}

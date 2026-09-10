import { Link } from "@tanstack/react-router";

import type { ServiceCategory } from "@/lib/kamsetu/types";
import { useLanguage } from "@/routes/__root";

const accentText = {
  terra: "text-terra",
  jewel: "text-jewel",
  saffron: "text-saffron",
  ink: "text-ink",
  "terra-deep": "text-terra-deep",
} as const;

/* =========================================================
   CATEGORY TRANSLATIONS
   ========================================================= */

const categoryTranslations: Record<
  string,
  {
    en: string;
    mr: string;
  }
> = {
  plumbing: {
    en: "Plumbing",
    mr: "प्लंबिंग",
  },
  "ac-repairing": {
    en: "AC Repairing",
    mr: "AC दुरुस्ती",
  },
  "fan-repairing": {
    en: "Fan Repairing",
    mr: "पंखा दुरुस्ती",
  },
  "electricity-issue": {
    en: "Electricity Issue",
    mr: "विद्युत समस्या",
  },
  "cooler-repairing": {
    en: "Cooler Repairing",
    mr: "कूलर दुरुस्ती",
  },
};

const taglineTranslations: Record<
  string,
  {
    en: string;
    mr: string;
  }
> = {
  plumbing: {
    en: "Tap, pipe & drain",
    mr: "नळ, पाईप आणि ड्रेनेज",
  },
  "ac-repairing": {
    en: "Cooling & gas",
    mr: "कूलिंग आणि गॅस",
  },
  "fan-repairing": {
    en: "Ceiling & table",
    mr: "सीलिंग आणि टेबल फॅन",
  },
  "electricity-issue": {
    en: "Wiring & MCB",
    mr: "वायरिंग आणि MCB",
  },
  "cooler-repairing": {
    en: "Pump & fan",
    mr: "पंप आणि फॅन",
  },
};

/* =========================================================
   CATEGORY CARD
   ========================================================= */

export function CategoryCard({
  category,
}: {
  category: ServiceCategory;
}) {
  const { language } = useLanguage();

  const translatedCategory =
    categoryTranslations[category.slug]?.[language] ?? category.name;

  const translatedTagline =
    taglineTranslations[category.slug]?.[language] ?? category.tagline;

  return (
    <Link
      to="/services/$category"
      params={{ category: category.slug }}
      className="panel group flex min-h-[132px] flex-col justify-between rounded-[18px] p-4 transition-transform active:scale-[.98]"
    >
      <span
        className={`text-xs font-semibold uppercase tracking-[0.12em] ${accentText[category.accent]}`}
      >
        {translatedCategory}
      </span>

      <span className="font-display text-base font-bold text-ink">
        {translatedTagline}
      </span>
    </Link>
  );
}

/* =========================================================
   CATEGORY GRID
   ========================================================= */

export function CategoryGrid({
  categories,
}: {
  categories: ServiceCategory[];
}) {
  const { language } = useLanguage();

  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      {categories.map((category) => (
        <CategoryCard key={category.slug} category={category} />
      ))}

      <div className="flex min-h-[132px] flex-col justify-between rounded-[18px] border-2 border-dashed border-ink/20 p-4">
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
          {language === "en" ? "More soon" : "लवकरच आणखी"}
        </span>

        <span className="font-display text-base font-bold text-ink-soft/70">
          {language === "en" ? "Solar & more" : "सोलर आणि इतर सेवा"}
        </span>
      </div>
    </div>
  );
}
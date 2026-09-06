import type { ServiceCategory, ServiceProblem } from "./types";

/**
 * The service taxonomy KamSetu operates on in Dhule.
 *
 * These are the app's fixed categories and problems (the same rows that live in
 * `service_categories` / `service_problems`). They are used for navigation and
 * labels; once the Supabase connection is wired, `queries.ts` reads them from
 * the database instead and this file becomes the offline fallback only.
 */

export const DEFAULT_CITY = "Dhule";

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: "plumbing",
    slug: "plumbing",
    name: "Plumbing",
    tagline: "Tap, pipe & drain",
    accent: "terra",
  },
  {
    id: "ac-repairing",
    slug: "ac-repairing",
    name: "AC Repairing",
    tagline: "Cooling & gas",
    accent: "jewel",
  },
  {
    id: "fan-repairing",
    slug: "fan-repairing",
    name: "Fan Repairing",
    tagline: "Ceiling & table",
    accent: "saffron",
  },
  {
    id: "electricity-issue",
    slug: "electricity-issue",
    name: "Electricity Issue",
    tagline: "Wiring & MCB",
    accent: "ink",
  },
  {
    id: "cooler-repairing",
    slug: "cooler-repairing",
    name: "Cooler Repairing",
    tagline: "Pump & fan",
    accent: "terra-deep",
  },
];

const PROBLEMS: Record<string, string[]> = {
  plumbing: [
    "Tap Leakage",
    "Pipe Cleaning",
    "Pipe Leakage",
    "Toilet Issue",
    "Drainage Cleaning",
    "Sewage Problem",
  ],
  "ac-repairing": [
    "AC Repairing",
    "AC Not Cooling",
    "AC Water Leakage",
    "AC Not Turning On",
    "AC Cleaning",
    "AC Unusual Noise",
  ],
  "fan-repairing": [
    "Fan Repairing",
    "Fan Not Working",
    "Fan Making Noise",
    "Fan Slow Speed",
    "Regulator Issue",
  ],
  "electricity-issue": [
    "Power Failure",
    "Switch or Socket Problem",
    "Wiring Problem",
    "MCB or Breaker Problem",
    "Light Connection",
  ],
  "cooler-repairing": [
    "Cooler Repairing",
    "Cooler Not Starting",
    "Water Pump Problem",
    "Cooler Fan Problem",
    "Water Leakage",
    "Cooling Problem",
  ],
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const SERVICE_PROBLEMS: ServiceProblem[] = Object.entries(PROBLEMS).flatMap(
  ([categorySlug, names]) =>
    names.map((name) => ({
      id: `${categorySlug}:${slugify(name)}`,
      slug: slugify(name),
      categorySlug,
      name,
    })),
);

export function findCategory(slug: string): ServiceCategory | undefined {
  return SERVICE_CATEGORIES.find((category) => category.slug === slug);
}

export function problemsForCategory(categorySlug: string): ServiceProblem[] {
  return SERVICE_PROBLEMS.filter((problem) => problem.categorySlug === categorySlug);
}

export function findProblem(
  categorySlug: string,
  problemSlug: string,
): ServiceProblem | undefined {
  return SERVICE_PROBLEMS.find(
    (problem) => problem.categorySlug === categorySlug && problem.slug === problemSlug,
  );
}

export function formatInr(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { BackLink, Screen, SectionHeading } from "@/components/kamsetu/Screen";
import { NoticeBlock } from "@/components/kamsetu/StateBlocks";
import { findCategory } from "@/lib/kamsetu/catalog";
import { problemsQuery } from "@/lib/kamsetu/queries";
import { useLanguage } from "@/routes/__root";

const problemTranslations: Record<string, string> = {
  "tap-leakage": "नळ गळती",
  "pipe-cleaning": "पाईप साफसफाई",
  "pipe-leakage": "पाईप गळती",
  "toilet-issue": "टॉयलेट समस्या",
  "drainage-cleaning": "ड्रेनेज साफसफाई",
  "sewage-problem": "सांडपाणी समस्या",

  "ac-repairing": "AC दुरुस्ती",
  "ac-not-cooling": "AC थंड होत नाही",
  "ac-water-leakage": "AC मधून पाणी गळत आहे",
  "ac-not-turning-on": "AC सुरू होत नाही",
  "ac-cleaning": "AC साफसफाई",
  "ac-unusual-noise": "AC मधून विचित्र आवाज",

  "fan-repairing": "पंखा दुरुस्ती",
  "fan-not-working": "पंखा चालत नाही",
  "fan-making-noise": "पंख्यातून आवाज येत आहे",
  "fan-slow-speed": "पंख्याचा वेग कमी आहे",
  "regulator-issue": "रेग्युलेटर समस्या",

  "power-failure": "वीज पुरवठा खंडित",
  "switch-or-socket-problem": "स्विच किंवा सॉकेट समस्या",
  "wiring-problem": "वायरिंग समस्या",
  "mcb-or-breaker-problem": "MCB किंवा ब्रेकर समस्या",
  "light-connection": "लाईट कनेक्शन समस्या",

  "cooler-repairing": "कूलर दुरुस्ती",
  "cooler-not-starting": "कूलर सुरू होत नाही",
  "water-pump-problem": "पाण्याच्या पंपाची समस्या",
  "cooler-fan-problem": "कूलर फॅनची समस्या",
  "water-leakage": "पाणी गळती",
  "cooling-problem": "कूलिंगची समस्या",
};

export const Route = createFileRoute("/_authenticated/services/$category")({
  head: ({ params }) => {
    const category = findCategory(params.category);

    const title = category
      ? `${category.name} in Dhule — KamSetu`
      : "Service — KamSetu";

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
    if (!findCategory(params.category)) {
      throw notFound();
    }

    await context.queryClient.ensureQueryData(
      problemsQuery(params.category),
    );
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
  const { data: problems } = useSuspenseQuery(
    problemsQuery(categorySlug),
  );

  const category = findCategory(categorySlug);
  const { language } = useLanguage();

  const getProblemName = (problem: {
    slug: string;
    name: string;
  }) => {
    if (language === "en") {
      return problem.name;
    }

    return problemTranslations[problem.slug] ?? problem.name;
  };

  const categoryName =
    language === "en"
      ? category?.name
      : category?.slug === "plumbing"
        ? "प्लंबिंग"
        : category?.slug === "ac-repairing"
          ? "AC दुरुस्ती"
          : category?.slug === "fan-repairing"
            ? "पंखा दुरुस्ती"
            : category?.slug === "electricity-issue"
              ? "विद्युत समस्या"
              : category?.slug === "cooler-repairing"
                ? "कूलर दुरुस्ती"
                : category?.name;

  return (
    <Screen>
      <section className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terra">
          {categoryName}
        </p>

        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          {language === "en"
            ? "What is the problem?"
            : "काय समस्या आहे?"}
        </h1>

        <p className="mt-2 text-[15px] text-ink-soft">
          {language === "en"
            ? "Choose the closest match — providers are shown for it."
            : "तुमच्या समस्येशी जुळणारा पर्याय निवडा — त्यासाठी उपलब्ध providers दाखवले जातील."}
        </p>
      </section>

      <section className="mt-8">
        <SectionHeading
          title={language === "en" ? "Problems" : "समस्या"}
          meta={
            language === "en"
              ? `${problems.length} listed`
              : `${problems.length} उपलब्ध`
          }
        />

        <div className="mt-4 space-y-3">
          {problems.map((problem) => (
            <Link
              key={problem.slug}
              to="/providers/$category/$problem"
              params={{
                category: categorySlug,
                problem: problem.slug,
              }}
              className="panel flex min-h-14 items-center gap-3 rounded-[18px] px-4 py-3 transition-transform active:scale-[.98]"
            >
              <span className="flex-1 font-display text-base font-bold text-ink">
                {getProblemName(problem)}
              </span>

              <span
                aria-hidden="true"
                className="text-ink-soft"
              >
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <BackLink
        to="/dashboard"
        label={
          language === "en"
            ? "Back to services"
            : "सेवांकडे परत जा"
        }
      />
    </Screen>
  );
}
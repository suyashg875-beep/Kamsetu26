import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { ProviderCard } from "@/components/kamsetu/ProviderCard";
import { BackLink, Screen, SectionHeading } from "@/components/kamsetu/Screen";
import { LoadingList, NoticeBlock } from "@/components/kamsetu/StateBlocks";
import { describeError } from "@/lib/kamsetu/backend";
import {
  DEFAULT_CITY,
  findCategory,
  findProblem,
} from "@/lib/kamsetu/catalog";
import { providersQuery } from "@/lib/kamsetu/queries";
import { useLanguage } from "@/routes/__root";

const categoryTranslations: Record<string, string> = {
  plumbing: "प्लंबिंग",
  "ac-repairing": "AC दुरुस्ती",
  "fan-repairing": "पंखा दुरुस्ती",
  "electricity-issue": "विद्युत समस्या",
  "cooler-repairing": "कूलर दुरुस्ती",
};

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

export const Route = createFileRoute(
  "/_authenticated/providers/$category/$problem",
)({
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
    if (!findProblem(params.category, params.problem)) {
      throw notFound();
    }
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
      <NoticeBlock
        title="Couldn't load providers"
        body="Please try again in a moment."
      />
      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  ),
});

function ProviderResults() {
  const {
    category: categorySlug,
    problem: problemSlug,
  } = Route.useParams();

  const category = findCategory(categorySlug);
  const problem = findProblem(categorySlug, problemSlug);

  const {
    data,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery(providersQuery(categorySlug, problemSlug));

  const { language } = useLanguage();

  const providers = data ?? [];

  const categoryName =
    language === "mr"
      ? categoryTranslations[categorySlug] ?? category?.name
      : category?.name;

  const problemName =
    language === "mr"
      ? problemTranslations[problemSlug] ?? problem?.name
      : problem?.name;

  return (
    <Screen>
      <section className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terra">
          {categoryName}
        </p>

        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          {problemName}
        </h1>

        <p className="mt-2 text-[15px] text-ink-soft">
          {language === "en"
            ? `Providers in ${DEFAULT_CITY}`
            : `${DEFAULT_CITY} मधील सेवा प्रदाते`}
        </p>
      </section>

      <section className="mt-8">
        <SectionHeading
          title={
            language === "en"
              ? "Matching providers"
              : "जुळणारे सेवा प्रदाते"
          }
          meta={
            isPending || isError
              ? undefined
              : language === "en"
                ? `${providers.length} found`
                : `${providers.length} सापडले`
          }
        />

        {isPending ? <LoadingList count={3} /> : null}

        {isError ? (
          <NoticeBlock
            title={
              language === "en"
                ? "Providers can't be shown yet"
                : "सेवा प्रदाते दाखवता येत नाहीत"
            }
            body={describeError(error)}
            action={
              <button
                type="button"
                onClick={() => void refetch()}
                className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream ring-1 ring-card/20 transition-transform active:scale-[.97]"
              >
                {language === "en"
                  ? "Try again"
                  : "पुन्हा प्रयत्न करा"}
              </button>
            }
          />
        ) : null}

        {!isPending && !isError && providers.length === 0 ? (
          <NoticeBlock
            title={
              language === "en"
                ? `No providers for ${problem?.name}`
                : `${problemName} साठी कोणतेही सेवा प्रदाते नाहीत`
            }
            body={
              language === "en"
                ? `No one is listed for this problem in ${DEFAULT_CITY} right now. Try a nearby problem or check again later.`
                : `सध्या ${DEFAULT_CITY} मध्ये या समस्येसाठी कोणताही सेवा प्रदाता उपलब्ध नाही. दुसरी समस्या निवडा किंवा नंतर पुन्हा तपासा.`
            }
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

      <BackLink
        to="/services/$category"
        label={
          language === "en"
            ? "Back to problems"
            : "समस्यांकडे परत जा"
        }
      />
    </Screen>
  );
}
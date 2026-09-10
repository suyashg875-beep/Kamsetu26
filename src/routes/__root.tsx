import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider } from "../lib/kamsetu/auth";

/* =========================================================
   KAMSETU LANGUAGE SYSTEM
   English + Marathi
   ========================================================= */

export type Language = "en" | "mr";

type LanguageContextType = {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }

  return context;
}

function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const savedLanguage = localStorage.getItem("kamsetu-language");

    if (savedLanguage === "en" || savedLanguage === "mr") {
      setLanguageState(savedLanguage);
    }
  }, []);

  const setLanguage = (newLanguage: Language) => {
    setLanguageState(newLanguage);
    localStorage.setItem("kamsetu-language", newLanguage);
  };

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "mr" : "en");
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

/* =========================================================
   LANGUAGE SWITCHER
   ========================================================= */

function LanguageSwitcher() {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      title={language === "en" ? "मराठीमध्ये बदला" : "Switch to English"}
      className="fixed bottom-5 right-5 z-[9999] inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground shadow-lg transition-all hover:scale-105 hover:bg-accent"
    >
      <span>🌐</span>

      <span>
        {language === "en" ? "मराठी" : "English"}
      </span>
    </button>
  );
}

/* =========================================================
   404 PAGE
   ========================================================= */

function NotFoundComponent() {
  const { language } = useLanguage();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>

        <h2 className="mt-4 text-xl font-semibold text-foreground">
          {language === "en" ? "Page not found" : "पेज सापडले नाही"}
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          {language === "en"
            ? "The page you're looking for doesn't exist or has been moved."
            : "तुम्ही शोधत असलेले पेज उपलब्ध नाही किंवा दुसरीकडे हलवले गेले आहे."}
        </p>

        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {language === "en" ? "Go home" : "मुख्य पेजवर जा"}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   ERROR PAGE
   ========================================================= */

function ErrorComponent({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  console.error(error);

  const router = useRouter();
  const { language } = useLanguage();

  useEffect(() => {
    reportLovableError(error, {
      boundary: "tanstack_root_error_component",
    });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {language === "en"
            ? "This page didn't load"
            : "हे पेज लोड झाले नाही"}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          {language === "en"
            ? "Something went wrong on our end. You can try refreshing or head back home."
            : "काहीतरी समस्या आली आहे. तुम्ही पुन्हा प्रयत्न करू शकता किंवा मुख्य पेजवर जाऊ शकता."}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {language === "en" ? "Try again" : "पुन्हा प्रयत्न करा"}
          </button>

          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {language === "en" ? "Go home" : "मुख्य पेज"}
          </a>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   ROOT ROUTE
   ========================================================= */

export const Route =
  createRootRouteWithContext<{ queryClient: QueryClient }>()({
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1",
        },
        {
          title: "KamSetu — Home Services in Dhule",
        },
        {
          name: "description",
          content:
            "KamSetu connects Dhule households with verified plumbers, electricians and appliance technicians.",
        },
        {
          property: "og:title",
          content: "KamSetu — Home Services in Dhule",
        },
        {
          property: "og:description",
          content:
            "Verified local plumbers, electricians and appliance technicians in Dhule, Maharashtra.",
        },
        {
          property: "og:type",
          content: "website",
        },
        {
          name: "twitter:card",
          content: "summary_large_image",
        },
      ],

      links: [
        {
          rel: "preconnect",
          href: "https://fonts.googleapis.com",
        },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossOrigin: "anonymous",
        },
        {
          rel: "stylesheet",
          href:
            "https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800;900&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600&display=swap",
        },
        {
          rel: "stylesheet",
          href: appCss,
        },
        {
          rel: "icon",
          href: "/favicon.ico",
          type: "image/x-icon",
        },
      ],
    }),

    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  });

/* =========================================================
   ROOT SHELL
   ========================================================= */

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>

      <body>
        {children}

        <Scripts />
      </body>
    </html>
  );
}

/* =========================================================
   ROOT COMPONENT
   ========================================================= */

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          {/* Language switch button available throughout KamSetu */}
          <LanguageSwitcher />

          {/* Required: nested routes render here */}
          <Outlet />
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
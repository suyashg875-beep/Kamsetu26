import { Link, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useAuth } from "@/lib/kamsetu/auth";
import { DEFAULT_CITY } from "@/lib/kamsetu/catalog";

function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <div className="ambient-wash absolute -inset-10" />
      <div className="floaty absolute -left-24 top-24 h-[440px] w-[440px] rotate-[-18deg] rounded-[40px] bg-card/45 ring-1 ring-card/70 backdrop-blur-xl" />
      <div className="floaty-alt absolute -right-20 top-1/3 h-[360px] w-[360px] rotate-[14deg] rounded-[40px] bg-jewel/10 ring-1 ring-card/60 backdrop-blur-xl" />
      <div className="floaty absolute -bottom-24 left-1/3 h-[300px] w-[300px] rotate-[8deg] rounded-[40px] bg-saffron/20 ring-1 ring-card/50 backdrop-blur-xl" />
    </div>
  );
}

export function AppHeader() {
  const { status, signOut } = useAuth();

  return (
    <header className="flex items-center justify-between">
      <Link to="/" className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-ink text-cream ring-1 ring-card/20">
          <span className="font-serif text-lg font-semibold">कम</span>
        </span>
        <span className="leading-none">
          <span className="block font-display text-lg font-extrabold tracking-tight">
            KamSetu
          </span>
          <span className="block font-serif text-[13px] italic text-terra-deep">धुळे</span>
        </span>
      </Link>
      <div className="flex items-center gap-2">
        <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-card/70 px-4 py-2 text-sm font-semibold text-ink ring-1 ring-border backdrop-blur-sm">
          <span className="text-terra">{DEFAULT_CITY}</span>
        </span>
        {status === "signed-in" ? (
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream ring-1 ring-card/20 transition-transform active:scale-[.97]"
          >
            Log out
          </button>
        ) : null}
      </div>
    </header>
  );
}

export function BackLink({ label, ...props }: LinkProps & { label: string }) {
  return (
    <Link
      {...props}
      className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft transition-colors hover:text-terra"
    >
      <span aria-hidden="true">←</span> {label}
    </Link>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream font-body text-ink selection:bg-saffron/30">
      <AmbientBackground />
      <div className="relative mx-auto max-w-[480px] px-4 pb-36 pt-6 sm:max-w-[560px]">
        <AppHeader />
        {children}
      </div>
    </div>
  );
}

export function SectionHeading({
  title,
  meta,
}: {
  title: string;
  meta?: string | undefined;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-display text-lg font-bold tracking-tight text-ink">{title}</h2>
      {meta ? <span className="text-xs font-medium text-ink-soft">{meta}</span> : null}
    </div>
  );
}

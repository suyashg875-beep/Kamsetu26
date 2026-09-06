import type { ReactNode } from "react";

export function Chip({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "jewel" | "saffron" | "terra";
}) {
  const tones = {
    neutral:
      "bg-ink/5 text-ink-soft ring-1 ring-ink/10",
    jewel: "bg-jewel/12 text-jewel ring-1 ring-jewel/25",
    saffron: "bg-saffron/15 text-terra-deep ring-1 ring-saffron/30",
    terra: "bg-terra/12 text-terra-deep ring-1 ring-terra/25",
  } as const;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function CardSkeleton() {
  return (
    <div className="panel mt-3 rounded-[20px] p-5" aria-hidden="true">
      <div className="flex items-start gap-4">
        <div className="shimmer size-16 shrink-0 rounded-xl bg-muted" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="shimmer h-4 w-2/3 rounded bg-muted" />
          <div className="shimmer h-3 w-1/2 rounded bg-muted" />
          <div className="shimmer h-3 w-3/5 rounded bg-muted" />
        </div>
        <div className="shimmer h-6 w-16 rounded bg-muted" />
      </div>
    </div>
  );
}

export function LoadingList({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading">
      {Array.from({ length: count }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}

export function NoticeBlock({
  symbol = "!",
  title,
  body,
  action,
}: {
  symbol?: string;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="mt-3 rounded-[20px] border-2 border-dashed border-ink/15 bg-card/40 p-6 text-center backdrop-blur-sm">
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-saffron/15 text-terra-deep ring-1 ring-saffron/30">
        <span className="font-display text-lg font-bold" aria-hidden="true">
          {symbol}
        </span>
      </div>
      <p className="mt-3 font-display text-base font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-[32ch] text-sm leading-relaxed text-ink-soft text-pretty">
        {body}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function FormMessage({ message, tone }: { message: string; tone: "error" | "info" }) {
  return (
    <p
      role={tone === "error" ? "alert" : undefined}
      className={`mt-3 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        tone === "error"
          ? "bg-destructive/10 text-destructive ring-1 ring-destructive/20"
          : "bg-ink/5 text-ink-soft ring-1 ring-ink/10"
      }`}
    >
      {message}
    </p>
  );
}

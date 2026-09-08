import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { BackLink, Screen, SectionHeading } from "@/components/kamsetu/Screen";
import {
  Chip,
  LoadingList,
  NoticeBlock,
} from "@/components/kamsetu/StateBlocks";
import { describeError } from "@/lib/kamsetu/backend";
import { formatInr } from "@/lib/kamsetu/catalog";
import { myRequestsQuery } from "@/lib/kamsetu/queries";
import type { ServiceRequestStatus } from "@/lib/kamsetu/types";

export const Route = createFileRoute("/_authenticated/requests")({
  head: () => ({
    meta: [
      { title: "My requests — KamSetu Dhule" },
      {
        name: "description",
        content:
          "Track your KamSetu service requests in Dhule: provider, problem, status and amount in ₹.",
      },
      { property: "og:title", content: "My requests — KamSetu" },
      {
        property: "og:description",
        content: "Track your home-service requests, their status and amounts.",
      },
    ],
  }),
  component: MyRequests,
});

const STATUS_LABEL: Record<ServiceRequestStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_MESSAGE: Record<ServiceRequestStatus, string> = {
  pending: "Your request is waiting for the provider to respond.",
  accepted: "Your request has been accepted by the provider.",
  in_progress: "The service is currently in progress.",
  completed: "This service request has been completed.",
  cancelled: "The provider has rejected or cancelled this request.",
};

const STATUS_TONE: Record<
  ServiceRequestStatus,
  "saffron" | "jewel" | "terra"
> = {
  pending: "saffron",
  accepted: "jewel",
  in_progress: "saffron",
  completed: "jewel",
  cancelled: "terra",
};

function MyRequests() {
  const { data, isPending, isError, error, refetch } =
    useQuery(myRequestsQuery());

  const requests = data ?? [];

  return (
    <Screen>
      <section className="mt-8">
        <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          My requests
        </h1>

        <p className="mt-2 text-[15px] text-ink-soft">
          Every visit you have asked for, newest first.
        </p>
      </section>

      <section className="mt-8">
        <SectionHeading
          title="Requests"
          meta={isPending || isError ? undefined : `${requests.length} total`}
        />

        {isPending ? <LoadingList count={2} /> : null}

        {isError ? (
          <NoticeBlock
            title="Requests can't be shown yet"
            body={describeError(error)}
            action={
              <button
                type="button"
                onClick={() => void refetch()}
                className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream ring-1 ring-card/20 transition-transform active:scale-[.97]"
              >
                Try again
              </button>
            }
          />
        ) : null}

        {!isPending && !isError && requests.length === 0 ? (
          <NoticeBlock
            title="No requests yet"
            body="Pick a service, choose your problem and send your first request."
          />
        ) : null}

        <div className="space-y-3">
          {requests.map((request) => (
            <article
              key={request.id}
              className="panel-solid rounded-[20px] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-base font-bold text-ink">
                    {request.problemName}
                  </h2>

                  <p className="mt-0.5 text-sm text-ink-soft">
                    {request.providerName} · {request.categoryName}
                  </p>
                </div>

                <Chip tone={STATUS_TONE[request.status]}>
                  {STATUS_LABEL[request.status]}
                </Chip>
              </div>

              <div className="mt-4 rounded-2xl bg-card/70 p-3 ring-1 ring-border">
                <p className="text-sm font-medium text-ink">
                  {STATUS_MESSAGE[request.status]}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
                {request.approxCharge !== null ? (
                  <span className="font-display text-sm font-bold text-ink">
                    {formatInr(request.approxCharge)}
                  </span>
                ) : null}

                <span>
                  {new Date(request.createdAt).toLocaleString("en-IN")}
                </span>

                <span className="capitalize">
                  {request.paymentMethod}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <BackLink to="/dashboard" label="Back to services" />
    </Screen>
  );
}
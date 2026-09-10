import { createFileRoute } from "@tanstack/react-router";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";

import {
  BackLink,
  Screen,
  SectionHeading,
} from "@/components/kamsetu/Screen";
import {
  Chip,
  LoadingList,
  NoticeBlock,
} from "@/components/kamsetu/StateBlocks";
import { describeError } from "@/lib/kamsetu/backend";
import { formatInr } from "@/lib/kamsetu/catalog";
import {
  myRequestsQuery,
  myReviewsQuery,
  createServiceReview,
  cancelCustomerServiceRequest,
} from "@/lib/kamsetu/queries";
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
      {
        property: "og:title",
        content: "My requests — KamSetu",
      },
      {
        property: "og:description",
        content:
          "Track your home-service requests, their status and amounts.",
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
  rejected: "Rejected",
  expired: "Expired",
};

const STATUS_MESSAGE: Record<ServiceRequestStatus, string> = {
  pending:
    "Your request is waiting for the provider to respond.",
  accepted:
    "Your request has been accepted by the provider.",
  in_progress:
    "The service is currently in progress.",
  completed:
    "This service request has been completed.",
  cancelled:
    "This service request was cancelled.",
  rejected:
    "Your request was rejected by the provider.",
  expired:
    "Your request expired because the provider did not respond within 10 minutes.",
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
  rejected: "terra",
  expired: "terra",
};

function MyRequests() {
  const queryClient = useQueryClient();

  const {
    data,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery(myRequestsQuery());

  const {
    data: reviews,
    isPending: reviewsPending,
  } = useQuery(myReviewsQuery());

  // ============================================================
  // REVIEW STATE
  // ============================================================

  const [reviewingRequestId, setReviewingRequestId] =
    useState<string | null>(null);

  const [selectedRating, setSelectedRating] =
    useState<number>(0);

  const [reviewText, setReviewText] =
    useState("");

  const [reviewError, setReviewError] =
    useState<string | null>(null);

  // ============================================================
  // CUSTOMER CANCEL STATE
  // ============================================================

  const [cancellingRequestId, setCancellingRequestId] =
    useState<string | null>(null);

  const [cancelReason, setCancelReason] =
    useState("");

  const [cancelError, setCancelError] =
    useState<string | null>(null);

  // ============================================================
  // REVIEW MUTATION
  // ============================================================

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!reviewingRequestId) {
        throw new Error(
          "Please select a service to review.",
        );
      }

      if (
        selectedRating < 1 ||
        selectedRating > 5
      ) {
        throw new Error(
          "Please select a rating between 1 and 5 stars.",
        );
      }

      await createServiceReview(
        reviewingRequestId,
        selectedRating,
        reviewText,
      );
    },

    onSuccess: async () => {
      setReviewingRequestId(null);
      setSelectedRating(0);
      setReviewText("");
      setReviewError(null);

      await queryClient.invalidateQueries({
        queryKey: ["service_reviews", "mine"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["service_requests", "mine"],
      });
    },

    onError: (mutationError) => {
      setReviewError(
        describeError(mutationError),
      );
    },
  });

  // ============================================================
  // CUSTOMER CANCEL MUTATION
  // ============================================================

  const cancelMutation = useMutation({
    mutationFn: async () => {
      if (!cancellingRequestId) {
        throw new Error(
          "Please select a request to cancel.",
        );
      }

      const reason = cancelReason.trim();

      if (!reason) {
        throw new Error(
          "Please enter a reason for cancelling the request.",
        );
      }

      await cancelCustomerServiceRequest(
        cancellingRequestId,
        reason,
      );
    },

    onSuccess: async () => {
      setCancellingRequestId(null);
      setCancelReason("");
      setCancelError(null);

      await queryClient.invalidateQueries({
        queryKey: ["service_requests", "mine"],
      });
    },

    onError: (mutationError) => {
      setCancelError(
        describeError(mutationError),
      );
    },
  });

  const requests = data ?? [];
  const submittedReviews = reviews ?? [];

  // ============================================================
  // REVIEW HELPERS
  // ============================================================

  function hasReview(requestId: string): boolean {
    return submittedReviews.some(
      (review) =>
        review.requestId === requestId,
    );
  }

  function startReview(requestId: string) {
    setReviewingRequestId(requestId);
    setSelectedRating(0);
    setReviewText("");
    setReviewError(null);
  }

  function cancelReview() {
    setReviewingRequestId(null);
    setSelectedRating(0);
    setReviewText("");
    setReviewError(null);
  }

  // ============================================================
  // CUSTOMER CANCEL HELPERS
  // ============================================================

  function canCustomerCancel(
    status: ServiceRequestStatus,
  ): boolean {
    return status === "pending";
  }

  function startCustomerCancel(
    requestId: string,
  ) {
    setCancellingRequestId(requestId);
    setCancelReason("");
    setCancelError(null);
  }

  function closeCustomerCancel() {
    if (cancelMutation.isPending) {
      return;
    }

    setCancellingRequestId(null);
    setCancelReason("");
    setCancelError(null);
  }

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
          meta={
            isPending || isError
              ? undefined
              : `${requests.length} total`
          }
        />

        {isPending ? (
          <LoadingList count={2} />
        ) : null}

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

        {!isPending &&
        !isError &&
        requests.length === 0 ? (
          <NoticeBlock
            title="No requests yet"
            body="Pick a service, choose your problem and send your first request."
          />
        ) : null}

        <div className="space-y-3">
          {requests.map((request) => {
            const alreadyReviewed =
              hasReview(request.id);

            const isReviewing =
              reviewingRequestId === request.id;

            const isCancelling =
              cancellingRequestId === request.id;

            const customerCanCancel =
              canCustomerCancel(
                request.status,
              );

            return (
              <article
                key={request.id}
                className="panel-solid rounded-[20px] p-5"
              >
                {/* =================================================
                    HEADER
                   ================================================= */}

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-base font-bold text-ink">
                      {request.problemName}
                    </h2>

                    <p className="mt-0.5 text-sm text-ink-soft">
                      {request.providerName} ·{" "}
                      {request.categoryName}
                    </p>
                  </div>

                  <Chip
                    tone={
                      STATUS_TONE[
                        request.status
                      ]
                    }
                  >
                    {
                      STATUS_LABEL[
                        request.status
                      ]
                    }
                  </Chip>
                </div>

                {/* =================================================
                    STATUS MESSAGE
                   ================================================= */}

                <div className="mt-4 rounded-2xl bg-card/70 p-3 ring-1 ring-border">
                  <p className="text-sm font-medium text-ink">
                    {
                      STATUS_MESSAGE[
                        request.status
                      ]
                    }
                  </p>
                </div>

                {/* =================================================
                    REQUEST INFO
                   ================================================= */}

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
                  {request.approxCharge !== null ? (
                    <span className="font-display text-sm font-bold text-ink">
                      {formatInr(
                        request.approxCharge,
                      )}
                    </span>
                  ) : null}

                  <span>
                    {new Date(
                      request.createdAt,
                    ).toLocaleString("en-IN")}
                  </span>

                  <span className="capitalize">
                    {request.paymentMethod}
                  </span>
                </div>

                {/* =================================================
                    CUSTOMER CANCEL REQUEST
                   ================================================= */}

                {customerCanCancel ? (
                  <div className="mt-5 border-t border-border pt-4">
                    {!isCancelling ? (
                      <button
                        type="button"
                        onClick={() =>
                          startCustomerCancel(
                            request.id,
                          )
                        }
                        className="inline-flex min-h-11 items-center justify-center rounded-full bg-terra/10 px-5 py-2.5 text-sm font-semibold text-terra ring-1 ring-terra/20 transition-transform active:scale-[.97]"
                      >
                        Cancel request
                      </button>
                    ) : (
                      <div className="rounded-2xl bg-card/70 p-4 ring-1 ring-border">
                        <p className="text-sm font-bold text-ink">
                          Cancel this request?
                        </p>

                        <p className="mt-1 text-xs text-ink-soft">
                          Please tell us why you want to
                          cancel this service request.
                        </p>

                        <textarea
                          value={cancelReason}
                          onChange={(event) => {
                            setCancelReason(
                              event.target.value,
                            );
                            setCancelError(null);
                          }}
                          placeholder="Enter cancellation reason..."
                          rows={3}
                          maxLength={500}
                          disabled={
                            cancelMutation.isPending
                          }
                          className="mt-4 w-full resize-none rounded-2xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none placeholder:text-ink-soft/60 focus:ring-2 focus:ring-ink/20 disabled:opacity-60"
                        />

                        {cancelError ? (
                          <div className="mt-3 rounded-xl bg-terra/10 px-3 py-2">
                            <p className="text-sm text-terra">
                              {cancelError}
                            </p>
                          </div>
                        ) : null}

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              cancelMutation.mutate()
                            }
                            disabled={
                              cancelMutation.isPending ||
                              !cancelReason.trim()
                            }
                            className="inline-flex min-h-11 items-center justify-center rounded-full bg-terra px-5 py-2.5 text-sm font-semibold text-cream transition-transform active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {cancelMutation.isPending
                              ? "Cancelling..."
                              : "Confirm cancel"}
                          </button>

                          <button
                            type="button"
                            onClick={
                              closeCustomerCancel
                            }
                            disabled={
                              cancelMutation.isPending
                            }
                            className="inline-flex min-h-11 items-center justify-center rounded-full bg-card px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-border transition-transform active:scale-[.97] disabled:opacity-50"
                          >
                            Keep request
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}

                {/* =================================================
                    IMPORTANT:
                    ACCEPTED / IN PROGRESS REQUESTS
                    CANNOT BE CANCELLED BY CUSTOMER
                   ================================================= */}

                {request.status === "accepted" ||
                request.status === "in_progress" ? (
                  <div className="mt-4 rounded-xl bg-jewel/5 px-3 py-2 ring-1 ring-jewel/10">
                    <p className="text-xs font-medium text-ink-soft">
                      🔒 This request cannot be cancelled
                      because the provider has already
                      accepted it.
                    </p>
                  </div>
                ) : null}

                {/* =================================================
                    RATING & REVIEW
                   ================================================= */}

                {request.status ===
                "completed" ? (
                  <div className="mt-5 border-t border-border pt-4">
                    {reviewsPending ? (
                      <p className="text-sm text-ink-soft">
                        Checking review status...
                      </p>
                    ) : alreadyReviewed ? (
                      <div className="rounded-2xl bg-card/70 p-4 ring-1 ring-border">
                        <p className="text-sm font-semibold text-ink">
                          ⭐ Review submitted
                        </p>

                        <p className="mt-1 text-xs text-ink-soft">
                          Thank you for rating your
                          service provider.
                        </p>
                      </div>
                    ) : isReviewing ? (
                      <div className="rounded-2xl bg-card/70 p-4 ring-1 ring-border">
                        <p className="text-sm font-bold text-ink">
                          Rate{" "}
                          {request.providerName}
                        </p>

                        <p className="mt-1 text-xs text-ink-soft">
                          How was your service?
                        </p>

                        {/* Stars */}
                        <div className="mt-4 flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map(
                            (star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  setSelectedRating(
                                    star,
                                  )
                                }
                                aria-label={`Rate ${star} stars`}
                                className={`text-3xl transition-transform active:scale-90 ${
                                  star <=
                                  selectedRating
                                    ? "text-saffron"
                                    : "text-ink-soft/30"
                                }`}
                              >
                                ★
                              </button>
                            ),
                          )}
                        </div>

                        <textarea
                          value={reviewText}
                          onChange={(event) =>
                            setReviewText(
                              event.target.value,
                            )
                          }
                          placeholder="Write an optional review..."
                          rows={3}
                          maxLength={500}
                          className="mt-4 w-full resize-none rounded-2xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none placeholder:text-ink-soft/60 focus:ring-2 focus:ring-ink/20"
                        />

                        {reviewError ? (
                          <div className="mt-3 rounded-xl bg-terra/10 px-3 py-2">
                            <p className="text-sm text-terra">
                              {reviewError}
                            </p>
                          </div>
                        ) : null}

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              reviewMutation.mutate()
                            }
                            disabled={
                              reviewMutation.isPending ||
                              selectedRating === 0
                            }
                            className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream transition-transform active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {reviewMutation.isPending
                              ? "Submitting..."
                              : "Submit review"}
                          </button>

                          <button
                            type="button"
                            onClick={
                              cancelReview
                            }
                            disabled={
                              reviewMutation.isPending
                            }
                            className="inline-flex min-h-11 items-center justify-center rounded-full bg-card px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-border transition-transform active:scale-[.97] disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          startReview(
                            request.id,
                          )
                        }
                        className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream transition-transform active:scale-[.97]"
                      >
                        ⭐ Rate provider
                      </button>
                    )}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      <BackLink
        to="/dashboard"
        label="Back to services"
      />
    </Screen>
  );
}
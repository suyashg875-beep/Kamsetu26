import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createFileRoute,
  useNavigate,
} from "@tanstack/react-router";

import {
  acceptServiceRequest,
  completeServiceRequest,
  providerRequestsQuery,
  rejectServiceRequest,
} from "@/lib/kamsetu/queries";
import { useAuth } from "@/lib/kamsetu/auth";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute(
  "/_authenticated/provider-dashboard",
)({
  component: ProviderDashboard,
});

function ProviderDashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { signOut } = useAuth();

 const {
  data: requests = [],
  isLoading,
  isError,
  error,
} = useQuery({
  ...providerRequestsQuery(),
  staleTime: 0,
  refetchOnMount: "always",
  refetchOnWindowFocus: true,
  refetchInterval: 15000,
});

  const {
  data: providerProfile,
  isLoading: isProfileLoading,
  isError: isProfileError,
  error: providerProfileError,
} = useQuery({
  queryKey: ["provider-profile"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc(
      "get_my_provider_profile",
    );

    if (error) {
      throw new Error(
        `Unable to load provider profile: ${error.message}`,
      );
    }

    if (!data || data.found === false) {
      throw new Error(
        "Your service provider profile was not found.",
      );
    }

    return data;
  },
  staleTime: 0,
  refetchOnMount: "always",
  refetchOnWindowFocus: true,
  refetchInterval: 15000,
});

  const acceptMutation = useMutation({
    mutationFn: acceptServiceRequest,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "service_requests",
            "provider",
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: ["provider-profile"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["service_providers"],
        }),
      ]);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({
      requestId,
      reason,
    }: {
      requestId: string;
      reason: string;
    }) =>
      rejectServiceRequest(
        requestId,
        reason,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [
          "service_requests",
          "provider",
        ],
      });
    },
  });

  const completeMutation = useMutation({
    mutationFn: completeServiceRequest,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "service_requests",
            "provider",
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: ["provider-profile"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["service_providers"],
        }),
      ]);
    },
  });

  const newRequests = requests.filter(
    (request) =>
      request.status === "pending",
  );

  const acceptedJobs = requests.filter(
    (request) =>
      request.status === "accepted" ||
      request.status === "in_progress",
  );

  const completedJobs = requests.filter(
    (request) =>
      request.status === "completed",
  );

  const rejectedJobs = requests.filter(
    (request) =>
      request.status === "rejected",
  );

  const expiredJobs = requests.filter(
    (request) =>
      request.status === "expired",
  );

  const cancelledJobs = requests.filter(
    (request) =>
      request.status === "cancelled",
  );

  const currentWorkStatus =
    providerProfile?.work_status === "busy"
      ? "BUSY"
      : "AVAILABLE";

  const formatDate = (
    date: string | null | undefined,
  ) => {
    if (!date) {
      return "Not specified";
    }

    return new Date(
      `${date}T00:00:00`,
    ).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (
    time: string | null | undefined,
  ) => {
    if (!time) {
      return "Not specified";
    }

    const [hours, minutes] =
      time.split(":");

    const hour = Number(hours);

    if (Number.isNaN(hour)) {
      return time;
    }

    const suffix =
      hour >= 12 ? "PM" : "AM";

    const displayHour =
      hour % 12 || 12;

    return `${displayHour}:${minutes} ${suffix}`;
  };

  const getStatusLabel = (
    status: string,
  ) => {
    switch (status) {
      case "pending":
        return "New";

      case "accepted":
        return "Accepted";

      case "in_progress":
        return "In Progress";

      case "completed":
        return "Completed";

      case "rejected":
        return "Rejected";

      case "cancelled":
        return "Cancelled";

      case "expired":
        return "Expired";

      default:
        return status;
    }
  };

  const getStatusClasses = (
    status: string,
  ) => {
    switch (status) {
      case "pending":
        return "bg-yellow-500/10 text-yellow-700";

      case "accepted":
      case "in_progress":
        return "bg-primary/10 text-primary";

      case "completed":
        return "bg-green-500/10 text-green-700";

      case "rejected":
      case "cancelled":
      case "expired":
        return "bg-destructive/10 text-destructive";

      default:
        return "bg-muted text-foreground";
    }
  };

  const handleAccept = (
    requestId: string,
  ) => {
    acceptMutation.mutate(requestId);
  };

  const handleReject = (
    requestId: string,
  ) => {
    const reason = window.prompt(
      "Why are you rejecting this service request?",
    );

    if (reason === null) {
      return;
    }

    const trimmedReason =
      reason.trim();

    if (!trimmedReason) {
      window.alert(
        "Please enter a rejection reason.",
      );
      return;
    }

    rejectMutation.mutate({
      requestId,
      reason: trimmedReason,
    });
  };

  const handleComplete = (
    requestId: string,
  ) => {
    const confirmed =
      window.confirm(
        "Are you sure this service has been completed?",
      );

    if (!confirmed) {
      return;
    }

    completeMutation.mutate(requestId);
  };

  const handleLogout = async () => {
    try {
      await signOut();

      await navigate({
        to: "/auth",
      });
    } catch (logoutError) {
      console.error(
        "Logout error:",
        logoutError,
      );
    }
  };

  const mutationError =
    acceptMutation.error ||
    rejectMutation.error ||
    completeMutation.error;

  const isMutationPending =
    acceptMutation.isPending ||
    rejectMutation.isPending ||
    completeMutation.isPending;

  const formatLocationUrl = (
    request: {
      googleMapsUrl?: string | null;
      latitude?: number | null;
      longitude?: number | null;
    },
  ) => {
    if (request.googleMapsUrl) {
      return request.googleMapsUrl;
    }

    if (
      request.latitude != null &&
      request.longitude != null
    ) {
      return `https://www.google.com/maps/search/?api=1&query=${request.latitude},${request.longitude}`;
    }

    return null;
  };

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl">
        {/* HEADER */}
        <div className="rounded-3xl border bg-card p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                KamSetu
              </p>

              <h1 className="mt-2 text-3xl font-bold text-foreground">
                Service Provider Dashboard
              </h1>

              <p className="mt-2 text-muted-foreground">
                Manage your service requests
                and jobs from one place.
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-opacity hover:opacity-80"
            >
              Logout
            </button>
          </div>

          {/* PROVIDER PROFILE */}
          <div className="mt-6 rounded-2xl border bg-background p-5">
            {isProfileLoading ? (
              <p className="text-sm text-muted-foreground">
                Loading provider profile...
              </p>
            ) : providerProfile ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Provider
                  </p>

                  <p className="mt-1 font-semibold text-foreground">
                    {providerProfile.full_name ??
                      "Provider"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Profession
                  </p>

                  <p className="mt-1 font-semibold text-foreground">
                    {providerProfile.profession ??
                      "Service Provider"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Phone
                  </p>

                  <p className="mt-1 font-semibold text-foreground">
                    {providerProfile.phone ??
                      "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Work Status
                  </p>

                  <div className="mt-2">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                        currentWorkStatus ===
                        "BUSY"
                          ? "bg-orange-500/10 text-orange-700"
                          : "bg-green-500/10 text-green-700"
                      }`}
                    >
                      {currentWorkStatus}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            {providerProfile ? (
              <div className="mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Area
                  </p>

                  <p className="mt-1 text-sm text-foreground">
                    {providerProfile.area ??
                      "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    City
                  </p>

                  <p className="mt-1 text-sm text-foreground">
                    {providerProfile.city ??
                      "Dhule"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Rating
                  </p>

                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {providerProfile.rating !=
                    null
                      ? `${Number(
                          providerProfile.rating,
                        ).toFixed(1)} / 5`
                      : "No ratings yet"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Completed Jobs
                  </p>

                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {providerProfile.completed_jobs ??
                      0}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* STATISTICS */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              New Requests
            </p>

            <p className="mt-2 text-3xl font-bold text-foreground">
              {isLoading
                ? "..."
                : newRequests.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              Active Jobs
            </p>

            <p className="mt-2 text-3xl font-bold text-foreground">
              {isLoading
                ? "..."
                : acceptedJobs.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              Completed
            </p>

            <p className="mt-2 text-3xl font-bold text-foreground">
              {isLoading
                ? "..."
                : completedJobs.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              Rejected
            </p>

            <p className="mt-2 text-3xl font-bold text-foreground">
              {isLoading
                ? "..."
                : rejectedJobs.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              Expired
            </p>

            <p className="mt-2 text-3xl font-bold text-foreground">
              {isLoading
                ? "..."
                : expiredJobs.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              Cancelled
            </p>

            <p className="mt-2 text-3xl font-bold text-foreground">
              {isLoading
                ? "..."
                : cancelledJobs.length}
            </p>
          </div>
        </div>

        {/* ERRORS */}
        {mutationError ? (
          <div className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
            <p className="font-semibold text-destructive">
              Unable to update request
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              {mutationError instanceof Error
                ? mutationError.message
                : "Something went wrong while updating the request."}
            </p>
          </div>
        ) : null}
{isProfileError ? (
  <div className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
    <p className="font-semibold text-destructive">
      Unable to load provider profile
    </p>

    <p className="mt-1 text-sm text-muted-foreground">
      {providerProfileError instanceof Error
        ? providerProfileError.message
        : "Something went wrong while loading your provider profile."}
    </p>
  </div>
) : null}
        {isError ? (
          <div className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
            <p className="font-semibold text-destructive">
              Unable to load service requests
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              {error instanceof Error
                ? error.message
                : "Something went wrong while loading your requests."}
            </p>
          </div>
        ) : null}

        {/* NEW REQUESTS */}
        <section className="mt-8 rounded-3xl border bg-card p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                New Service Requests
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Review customer details before accepting or rejecting.
              </p>
            </div>

            {!isLoading &&
            newRequests.length > 0 ? (
              <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                {newRequests.length} new
              </span>
            ) : null}
          </div>

          {isLoading ? (
            <div className="mt-6 rounded-2xl border border-dashed p-6 text-center">
              <p className="font-semibold text-foreground">
                Loading requests...
              </p>
            </div>
          ) : newRequests.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed p-6 text-center">
              <p className="font-semibold text-foreground">
                No new requests
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                You are all caught up for now.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {newRequests.map(
                (request) => {
                  const locationUrl =
                    formatLocationUrl(
                      request,
                    );

                  return (
                    <div
                      key={request.id}
                      className="rounded-2xl border p-5"
                    >
                      {/* TOP */}
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-lg font-bold text-foreground">
                            {request.customerName ??
                              "Customer"}
                          </p>

                          {request.customerPhone ? (
                            <a
                              href={`tel:${request.customerPhone}`}
                              className="mt-1 inline-block text-sm font-semibold text-primary"
                            >
                              📞{" "}
                              {
                                request.customerPhone
                              }
                            </a>
                          ) : (
                            <p className="mt-1 text-sm text-muted-foreground">
                              Phone not available
                            </p>
                          )}
                        </div>

                        <span
                          className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
                            request.status,
                          )}`}
                        >
                          {getStatusLabel(
                            request.status,
                          )}
                        </span>
                      </div>

                      {/* SERVICE */}
                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-background p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Service
                          </p>

                          <p className="mt-1 font-semibold text-foreground">
                            {request.categoryName}
                          </p>
                        </div>

                        <div className="rounded-xl bg-background p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Problem
                          </p>

                          <p className="mt-1 font-semibold text-foreground">
                            {request.problemName}
                          </p>
                        </div>
                      </div>

                      {/* SCHEDULE */}
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-background p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Requested Date
                          </p>

                          <p className="mt-1 font-semibold text-foreground">
                            {formatDate(
                              request.preferredDate,
                            )}
                          </p>
                        </div>

                        <div className="rounded-xl bg-background p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Requested Time
                          </p>

                          <p className="mt-1 font-semibold text-foreground">
                            {formatTime(
                              request.preferredTime,
                            )}
                          </p>
                        </div>
                      </div>

                      {/* CUSTOMER / SERVICE LOCATION */}
                      <div className="mt-3 rounded-xl bg-background p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Service Location
                        </p>

                        <p className="mt-1 text-sm text-foreground">
                          {request.address ||
                            "Address not available"}
                        </p>

                        {locationUrl ? (
                          <a
                            href={locationUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                          >
                            Open Location in Google Maps →
                          </a>
                        ) : (
                          <p className="mt-2 text-xs text-muted-foreground">
                            Location link not available
                          </p>
                        )}
                      </div>

                      {/* BOOKING FOR OTHER */}
                      {request.bookingFor ===
                      "other" ? (
                        <div className="mt-3 rounded-xl border border-dashed p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Service for someone else
                          </p>

                          <div className="mt-3 space-y-2 text-sm">
                            <p className="text-foreground">
                              <span className="font-semibold">
                                Name:
                              </span>{" "}
                              {request.otherPersonName ??
                                "Not available"}
                            </p>

                            <p className="text-foreground">
                              <span className="font-semibold">
                                Mobile:
                              </span>{" "}
                              {request.otherPersonPhone ??
                                "Not available"}
                            </p>

                            <p className="text-foreground">
                              <span className="font-semibold">
                                Address:
                              </span>{" "}
                              {request.otherPersonAddress ??
                                "Not available"}
                            </p>

                            {request.otherPersonLandmark ? (
                              <p className="text-foreground">
                                <span className="font-semibold">
                                  Landmark:
                                </span>{" "}
                                {
                                  request.otherPersonLandmark
                                }
                              </p>
                            ) : null}

                            {request.otherPersonNotes ? (
                              <p className="text-foreground">
                                <span className="font-semibold">
                                  Notes:
                                </span>{" "}
                                {
                                  request.otherPersonNotes
                                }
                              </p>
                            ) : null}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 rounded-xl border border-dashed p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Service for
                          </p>

                          <p className="mt-1 text-sm font-semibold text-foreground">
                            Customer themselves
                          </p>
                        </div>
                      )}

                      {/* NOTES */}
                      {request.notes ? (
                        <div className="mt-3 rounded-xl bg-background p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Customer Notes
                          </p>

                          <p className="mt-1 text-sm text-foreground">
                            {request.notes}
                          </p>
                        </div>
                      ) : null}

                      {/* ACTIONS */}
                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleAccept(
                              request.id,
                            )
                          }
                          disabled={
                            isMutationPending
                          }
                          className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {acceptMutation.isPending &&
                          acceptMutation.variables ===
                            request.id
                            ? "Accepting..."
                            : "Accept Request"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleReject(
                              request.id,
                            )
                          }
                          disabled={
                            isMutationPending
                          }
                          className="w-full rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-semibold text-destructive transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {rejectMutation.isPending &&
                          rejectMutation.variables?.requestId ===
                            request.id
                            ? "Rejecting..."
                            : "Reject Request"}
                        </button>
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          )}
        </section>

        {/* ACTIVE JOBS */}
        <section className="mt-8 rounded-3xl border bg-card p-6">
          <h2 className="text-xl font-bold text-foreground">
            Active Jobs
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Accepted and in-progress service requests.
          </p>

          {acceptedJobs.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed p-6 text-center">
              <p className="font-semibold text-foreground">
                No active jobs
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {acceptedJobs.map(
                (request) => {
                  const locationUrl =
                    formatLocationUrl(
                      request,
                    );

                  return (
                    <div
                      key={request.id}
                      className="rounded-2xl border p-5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-lg font-bold text-foreground">
                            {request.customerName ??
                              "Customer"}
                          </p>

                          {request.customerPhone ? (
                            <a
                              href={`tel:${request.customerPhone}`}
                              className="mt-1 inline-block text-sm font-semibold text-primary"
                            >
                              📞{" "}
                              {
                                request.customerPhone
                              }
                            </a>
                          ) : null}
                        </div>

                        <span
                          className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
                            request.status,
                          )}`}
                        >
                          {getStatusLabel(
                            request.status,
                          )}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Service
                          </p>

                          <p className="mt-1 text-sm font-semibold text-foreground">
                            {
                              request.categoryName
                            }
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Problem
                          </p>

                          <p className="mt-1 text-sm font-semibold text-foreground">
                            {
                              request.problemName
                            }
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Date
                          </p>

                          <p className="mt-1 text-sm text-foreground">
                            {formatDate(
                              request.preferredDate,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Time
                          </p>

                          <p className="mt-1 text-sm text-foreground">
                            {formatTime(
                              request.preferredTime,
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 rounded-xl bg-background p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Service Location
                        </p>

                        <p className="mt-1 text-sm text-foreground">
                          {request.address ||
                            "Address not available"}
                        </p>

                        {locationUrl ? (
                          <a
                            href={locationUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                          >
                            Open Location in Google Maps →
                          </a>
                        ) : null}
                      </div>

                      {request.bookingFor ===
                      "other" ? (
                        <div className="mt-4 rounded-xl border border-dashed p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Person Receiving Service
                          </p>

                          <p className="mt-2 text-sm text-foreground">
                            <span className="font-semibold">
                              Name:
                            </span>{" "}
                            {request.otherPersonName ??
                              "Not available"}
                          </p>

                          <p className="mt-1 text-sm text-foreground">
                            <span className="font-semibold">
                              Mobile:
                            </span>{" "}
                            {request.otherPersonPhone ??
                              "Not available"}
                          </p>

                          <p className="mt-1 text-sm text-foreground">
                            <span className="font-semibold">
                              Address:
                            </span>{" "}
                            {request.otherPersonAddress ??
                              "Not available"}
                          </p>
                        </div>
                      ) : null}

                      {request.notes ? (
                        <p className="mt-4 text-sm text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            Notes:
                          </span>{" "}
                          {request.notes}
                        </p>
                      ) : null}

                      <button
                        type="button"
                        onClick={() =>
                          handleComplete(
                            request.id,
                          )
                        }
                        disabled={
                          isMutationPending
                        }
                        className="mt-5 w-full rounded-xl border bg-background px-4 py-3 text-sm font-semibold text-foreground transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {completeMutation.isPending &&
                        completeMutation.variables ===
                          request.id
                          ? "Completing..."
                          : "Mark as Completed"}
                      </button>
                    </div>
                  );
                },
              )}
            </div>
          )}
        </section>

        {/* HISTORY */}
        <section className="mt-8 rounded-3xl border bg-card p-6">
          <h2 className="text-xl font-bold text-foreground">
            Request History
          </h2>

          <div className="mt-6 space-y-4">
            {[
              ...completedJobs,
              ...rejectedJobs,
              ...expiredJobs,
              ...cancelledJobs,
            ].length === 0 ? (
              <div className="rounded-2xl border border-dashed p-6 text-center">
                <p className="font-semibold text-foreground">
                  No request history yet
                </p>
              </div>
            ) : (
              [
                ...completedJobs,
                ...rejectedJobs,
                ...expiredJobs,
                ...cancelledJobs,
              ].map((request) => (
                <div
                  key={`history-${request.id}`}
                  className="rounded-2xl border p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-semibold text-foreground">
                        {
                          request.problemName
                        }
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Customer:{" "}
                        {request.customerName ??
                          "Customer"}
                      </p>
                    </div>

                    <span
                      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
                        request.status,
                      )}`}
                    >
                      {getStatusLabel(
                        request.status,
                      )}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-muted-foreground">
                    {request.categoryName}
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <p className="text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        Date:
                      </span>{" "}
                      {formatDate(
                        request.preferredDate,
                      )}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        Time:
                      </span>{" "}
                      {formatTime(
                        request.preferredTime,
                      )}
                    </p>
                  </div>

                  {request.declineReason ? (
                    <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-destructive">
                        Reason
                      </p>

                      <p className="mt-1 text-sm text-foreground">
                        {
                          request.declineReason
                        }
                      </p>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
} from "@tanstack/react-router";
import { useMemo, useState } from "react";

import {
  pendingProvidersQuery,
  rejectServiceProvider,
  verifyServiceProvider,
} from "@/lib/kamsetu/queries";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/routes/__root";

export const Route = createFileRoute(
  "/_authenticated/admin-verification",
)({
  component: AdminVerificationPage,
});

type ProviderRow = {
  id: string;
  auth_user_id: string | null;
  full_name: string;
  phone: string;
  profession: string;
  area: string | null;
  city: string;
  experience_years: number | null;
  approximate_charge: number | string | null;
  is_available: boolean | null;
  verification_status: string | null;
  work_status: string | null;
  rating: number | string | null;
  completed_jobs: number | null;
  profile_image_url: string | null;
  created_at: string | null;
};

type RequestRow = {
  id: string;
  request_status: string;
  payment_method: string | null;
  created_at: string;
  preferred_date: string | null;
  preferred_time: string | null;
  customer_address: string | null;
  problem_description: string | null;
  provider_id: string | null;
  customer_id: string | null;
  expires_at: string | null;
  latitude: number | null;
  longitude: number | null;
  google_maps_url: string | null;
  booking_for: string | null;
  other_person_name: string | null;
  other_person_phone: string | null;
  other_person_address: string | null;
  other_person_landmark: string | null;
  other_person_notes: string | null;
  decline_reason: string | null;
  cancelled_by: string | null;
  customer_name: string | null;
  customer_phone: string | null;
};

function AdminVerificationPage() {
  const queryClient = useQueryClient();
  const { language } = useLanguage();
  const isMarathi = language === "mr";

  const [providerSearch, setProviderSearch] = useState("");

  const [providerFilter, setProviderFilter] = useState<
    "all" | "available" | "busy" | "unavailable"
  >("all");

  const [requestFilter, setRequestFilter] = useState<
    | "all"
    | "active"
    | "completed"
    | "cancelled"
    | "rejected"
    | "expired"
  >("all");

  /* =========================================================
     TRANSLATIONS
     ========================================================= */

  const text = {
    admin: isMarathi ? "KamSetu प्रशासक" : "KamSetu Admin",

    dashboard: isMarathi ? "प्रशासक डॅशबोर्ड" : "Admin Dashboard",

    description: isMarathi
      ? "सेवा प्रदाते, सेवा विनंत्या, पडताळणी आणि प्लॅटफॉर्मची गतिविधी तपासा."
      : "Monitor providers, service requests, verification and platform activity.",

    refresh: isMarathi ? "↻ रिफ्रेश" : "↻ Refresh",

    refreshing: isMarathi ? "रिफ्रेश होत आहे..." : "Refreshing...",

    exit: isMarathi ? "बाहेर पडा" : "Exit",

    liveMonitoring: isMarathi ? "● लाईव्ह मॉनिटरिंग" : "● Live monitoring",

    autoRefresh: isMarathi
      ? "डॅशबोर्ड दर 15 सेकंदांनी आपोआप रिफ्रेश होतो."
      : "Dashboard automatically refreshes every 15 seconds.",

    checkingAccess: isMarathi
      ? "Admin access तपासत आहे..."
      : "Checking admin access...",

    unableVerify: isMarathi
      ? "तुमचे खाते सत्यापित करता आले नाही"
      : "Unable to verify your account",

    loginMessage: isMarathi
      ? "कृपया तुमच्या KamSetu खात्याने लॉगिन केले आहे याची खात्री करा."
      : "Please make sure you are logged in with your KamSetu account.",

    accessDenied: isMarathi ? "प्रवेश नाकारला" : "Access Denied",

    adminOnly: isMarathi
      ? "हा डॅशबोर्ड फक्त KamSetu administrators साठी आहे."
      : "This dashboard is restricted to KamSetu administrators.",

    currentRole: isMarathi ? "सध्याची भूमिका" : "Current role",

    unknown: isMarathi ? "अज्ञात" : "unknown",

    backLogin: isMarathi ? "लॉगिनकडे परत जा" : "Back to Login",

    welcome: isMarathi ? "स्वागत आहे" : "Welcome",

    signedAdmin: isMarathi
      ? "तुम्ही KamSetu administrator म्हणून लॉगिन आहात."
      : "You are signed in as a KamSetu administrator.",

    adminVerified: isMarathi ? "✓ Admin सत्यापित" : "✓ Admin Verified",

    platformOverview: isMarathi
      ? "प्लॅटफॉर्मचा आढावा"
      : "Platform Overview",

    platformStatus: isMarathi
      ? "सध्याची KamSetu प्लॅटफॉर्म स्थिती."
      : "Current KamSetu platform status.",

    totalProviders: isMarathi ? "एकूण सेवा प्रदाते" : "Total Providers",

    verifiedProviders: isMarathi
      ? "सत्यापित सेवा प्रदाते"
      : "Verified Providers",

    pendingProviders: isMarathi
      ? "प्रलंबित सेवा प्रदाते"
      : "Pending Providers",

    availableProviders: isMarathi
      ? "उपलब्ध सेवा प्रदाते"
      : "Available Providers",

    busyProviders: isMarathi ? "व्यस्त सेवा प्रदाते" : "Busy Providers",

    rejectedProviders: isMarathi
      ? "नाकारलेले सेवा प्रदाते"
      : "Rejected Providers",

    requestStatistics: isMarathi
      ? "सेवा विनंती आकडेवारी"
      : "Service Request Statistics",

    requestLifecycle: isMarathi
      ? "प्लॅटफॉर्मवरील सेवा विनंत्यांची सध्याची स्थिती."
      : "Platform-wide request lifecycle.",

    total: isMarathi ? "एकूण" : "Total",

    pending: isMarathi ? "प्रलंबित" : "Pending",

    acceptedActive: isMarathi
      ? "स्वीकृत / सक्रिय"
      : "Accepted / Active",

    completed: isMarathi ? "पूर्ण" : "Completed",

    rejected: isMarathi ? "नाकारले" : "Rejected",

    cancelled: isMarathi ? "रद्द" : "Cancelled",

    expired: isMarathi ? "कालबाह्य" : "Expired",

    verification: isMarathi
      ? "सेवा प्रदाता पडताळणी"
      : "Provider Verification",

    verificationDescription: isMarathi
      ? "ग्राहकांना उपलब्ध करण्यापूर्वी नवीन सेवा प्रदात्यांचे तपशील तपासा."
      : "Review new service providers before they become available to customers.",

    pendingLabel: isMarathi ? "प्रलंबित" : "Pending",

    loadingPending: isMarathi
      ? "प्रलंबित सेवा प्रदाते लोड होत आहेत..."
      : "Loading pending providers...",

    unablePending: isMarathi
      ? "प्रलंबित सेवा प्रदाते लोड करता आले नाहीत"
      : "Unable to load pending providers",

    somethingWrong: isMarathi
      ? "काहीतरी चूक झाली."
      : "Something went wrong while loading providers.",

    noPending: isMarathi
      ? "प्रलंबित सेवा प्रदाते नाहीत"
      : "No pending providers",

    allReviewed: isMarathi
      ? "सर्व सेवा प्रदात्यांच्या अर्जांचे परीक्षण झाले आहे."
      : "All provider applications have been reviewed.",

    phone: isMarathi ? "फोन" : "Phone",

    area: isMarathi ? "परिसर" : "Area",

    city: isMarathi ? "शहर" : "City",

    experience: isMarathi ? "अनुभव" : "Experience",

    charge: isMarathi ? "अंदाजे शुल्क" : "Approx. Charge",

    availability: isMarathi ? "उपलब्धता" : "Availability",

    available: isMarathi ? "उपलब्ध" : "Available",

    unavailable: isMarathi ? "अनुपलब्ध" : "Unavailable",

    years: isMarathi ? "वर्षे" : "years",

    notSpecified: isMarathi ? "दिलेली नाही" : "Not specified",

    verifyProvider: isMarathi
      ? "सेवा प्रदाता सत्यापित करा"
      : "Verify Provider",

    verifying: isMarathi ? "सत्यापित करत आहे..." : "Verifying...",

    reject: isMarathi ? "नकार द्या" : "Reject",

    rejecting: isMarathi ? "नकार देत आहे..." : "Rejecting...",

    unableVerifyProvider: isMarathi
      ? "सेवा प्रदाता सत्यापित करता आला नाही."
      : "Unable to verify provider.",

    unableRejectProvider: isMarathi
      ? "सेवा प्रदाता नाकारता आला नाही."
      : "Unable to reject provider.",

    allProviders: isMarathi ? "सर्व सेवा प्रदाते" : "All Providers",

    allProvidersDescription: isMarathi
      ? "सेवा प्रदात्यांची पडताळणी, उपलब्धता आणि कामाची स्थिती तपासा."
      : "Monitor provider verification, availability and work status.",

    searchPlaceholder: isMarathi
      ? "नाव, फोन, व्यवसाय शोधा..."
      : "Search name, phone, profession...",

    allStatus: isMarathi ? "सर्व स्थिती" : "All Status",

    showing: isMarathi ? "दाखवत आहे" : "Showing",

    of: isMarathi ? "पैकी" : "of",

    providers: isMarathi ? "सेवा प्रदाते" : "providers",

    noProviders: isMarathi
      ? "सेवा प्रदाते सापडले नाहीत"
      : "No providers found",

    trySearch: isMarathi
      ? "दुसरा शोध किंवा status filter वापरून पहा."
      : "Try another search or status filter.",

    rating: isMarathi ? "रेटिंग" : "Rating",

    noRatings: isMarathi ? "रेटिंग नाही" : "No ratings",

    completedJobs: isMarathi
      ? "पूर्ण झालेली कामे"
      : "Completed Jobs",

    areaNotSpecified: isMarathi
      ? "परिसर दिलेला नाही"
      : "Area not specified",

    serviceRequests: isMarathi ? "सेवा विनंत्या" : "Service Requests",

    requestsDescription: isMarathi
      ? "संपूर्ण प्लॅटफॉर्मवरील विनंत्यांचा इतिहास आणि स्थिती तपासा."
      : "Platform-wide request history and status monitoring.",

    allRequests: isMarathi ? "सर्व विनंत्या" : "All Requests",

    active: isMarathi ? "सक्रिय" : "Active",

    loadingRequests: isMarathi
      ? "सेवा विनंत्या लोड होत आहेत..."
      : "Loading service requests...",

    unableRequests: isMarathi
      ? "सेवा विनंत्या लोड करता आल्या नाहीत"
      : "Unable to load service requests",

    noRequests: isMarathi
      ? "सेवा विनंत्या सापडल्या नाहीत"
      : "No service requests found",

    noRequestsFilter: isMarathi
      ? "या filter मध्ये कोणत्याही विनंत्या नाहीत."
      : "There are no requests in this filter.",

    request: isMarathi ? "विनंती" : "Request",

    created: isMarathi ? "तयार केले" : "Created",

    customer: isMarathi ? "ग्राहक" : "Customer",

    name: isMarathi ? "नाव" : "Name",

    mobile: isMarathi ? "मोबाईल" : "Mobile",

    bookingForSomeone: isMarathi
      ? "दुसऱ्या व्यक्तीसाठी बुकिंग"
      : "Booking for someone else",

    personName: isMarathi ? "व्यक्तीचे नाव" : "Person Name",

    address: isMarathi ? "पत्ता" : "Address",

    landmark: isMarathi ? "लँडमार्क" : "Landmark",

    notes: isMarathi ? "नोंदी" : "Notes",

    notAvailable: isMarathi ? "उपलब्ध नाही" : "Not available",

    requestedDate: isMarathi ? "विनंतीची तारीख" : "Requested Date",

    requestedTime: isMarathi ? "विनंतीची वेळ" : "Requested Time",

    payment: isMarathi ? "पेमेंट" : "Payment",

    cashCod: isMarathi ? "रोख / COD" : "Cash / COD",

    providerId: isMarathi ? "सेवा प्रदाता ID" : "Provider ID",

    notAssigned: isMarathi
      ? "नियुक्त केलेले नाही"
      : "Not assigned",

    serviceLocation: isMarathi
      ? "सेवेचे स्थान"
      : "Service Location",

    coordinates: "Coordinates",

    openMaps: isMarathi
      ? "🗺️ Google Maps मध्ये उघडा"
      : "🗺️ Open in Google Maps",

    problemNotes: isMarathi
      ? "समस्या / नोंदी"
      : "Problem / Notes",

    reason: isMarathi ? "कारण" : "Reason",

    by: isMarathi ? "द्वारे" : "By",

    requestExpired: isMarathi
      ? "विनंती कालबाह्य"
      : "Request Expired",

    timeoutReason: isMarathi
      ? "सेवा प्रदात्याने 10 मिनिटांत प्रतिसाद दिला नाही."
      : "Provider did not respond within 10 minutes.",
  };

  /* =========================================================
     ADMIN PROFILE
     ========================================================= */

  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
  } = useQuery({
    queryKey: ["admin-profile"],

    queryFn: async () => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw new Error(
          `Unable to identify the logged-in user: ${userError.message}`,
        );
      }

      if (!user) {
        throw new Error(
          "You must be logged in to access this page.",
        );
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        throw new Error(
          `Unable to load your profile: ${error.message}`,
        );
      }

      return data;
    },

    retry: false,
  });

  const isAdmin = profile?.role === "admin";

  /* =========================================================
     PENDING PROVIDERS
     ========================================================= */

  const {
    data: pendingProviders = [],
    isLoading: isPendingProvidersLoading,
    isError: isPendingProvidersError,
    error: pendingProvidersError,
  } = useQuery({
    ...pendingProvidersQuery(),
    enabled: isAdmin,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  /* =========================================================
     ALL PROVIDERS
     ========================================================= */

  const {
    data: allProviders = [],
    isLoading: isAllProvidersLoading,
    isError: isAllProvidersError,
    error: allProvidersError,
  } = useQuery<ProviderRow[]>({
    queryKey: ["admin", "providers", "all"],

    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_providers")
        .select(`
          id,
          auth_user_id,
          full_name,
          phone,
          profession,
          area,
          city,
          experience_years,
          approximate_charge,
          is_available,
          verification_status,
          work_status,
          rating,
          completed_jobs,
          profile_image_url,
          created_at
        `)
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        throw new Error(
          `Unable to load providers: ${error.message}`,
        );
      }

      return data ?? [];
    },

    enabled: isAdmin,
    retry: false,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  /* =========================================================
     ALL SERVICE REQUESTS
     ========================================================= */

  const {
    data: requests = [],
    isLoading: isRequestsLoading,
    isError: isRequestsError,
    error: requestsError,
  } = useQuery<RequestRow[]>({
    queryKey: ["admin", "service_requests", "all"],

    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_requests")
        .select(`
          id,
          request_status,
          payment_method,
          created_at,
          preferred_date,
          preferred_time,
          customer_address,
          problem_description,
          provider_id,
          customer_id,
          expires_at,
          latitude,
          longitude,
          google_maps_url,
          booking_for,
          other_person_name,
          other_person_phone,
          other_person_address,
          other_person_landmark,
          other_person_notes,
          decline_reason,
          cancelled_by,
          customer_name,
          customer_phone
        `)
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        throw new Error(
          `Unable to load service requests: ${error.message}`,
        );
      }

      return data ?? [];
    },

    enabled: isAdmin,
    retry: false,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  /* =========================================================
     VERIFY PROVIDER
     ========================================================= */

  const verifyMutation = useMutation({
    mutationFn: verifyServiceProvider,

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "service_providers",
            "verification",
            "pending",
          ],
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "admin",
            "providers",
            "all",
          ],
        }),
      ]);
    },
  });

  /* =========================================================
     REJECT PROVIDER
     ========================================================= */

  const rejectMutation = useMutation({
    mutationFn: rejectServiceProvider,

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "service_providers",
            "verification",
            "pending",
          ],
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "admin",
            "providers",
            "all",
          ],
        }),
      ]);
    },
  });

  const isProviderActionRunning =
    verifyMutation.isPending ||
    rejectMutation.isPending;

  /* =========================================================
     MANUAL REFRESH
     ========================================================= */

  const [isRefreshing, setIsRefreshing] = useState(false);

  async function refreshDashboard() {
    setIsRefreshing(true);

    try {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin"],
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "service_providers",
            "verification",
            "pending",
          ],
        }),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }

  /* =========================================================
     STATISTICS
     ========================================================= */

  const totalProviders = allProviders.length;

  const verifiedProviders = allProviders.filter(
    (provider) =>
      provider.verification_status === "verified",
  ).length;

  const rejectedProviders = allProviders.filter(
    (provider) =>
      provider.verification_status === "rejected",
  ).length;

  const pendingProvidersCount = allProviders.filter(
    (provider) =>
      provider.verification_status === "pending",
  ).length;

  const availableProviders = allProviders.filter(
    (provider) =>
      provider.verification_status === "verified" &&
      provider.is_available === true &&
      provider.work_status === "available",
  ).length;

  const busyProviders = allProviders.filter(
    (provider) =>
      provider.verification_status === "verified" &&
      provider.work_status === "busy",
  ).length;

  const totalRequests = requests.length;

  const pendingRequests = requests.filter(
    (request) =>
      request.request_status === "pending",
  ).length;

  const acceptedRequests = requests.filter(
    (request) =>
      request.request_status === "accepted" ||
      request.request_status === "provider_assigned" ||
      request.request_status === "scheduled" ||
      request.request_status === "in_progress",
  ).length;

  const completedRequests = requests.filter(
    (request) =>
      request.request_status === "completed",
  ).length;

  const rejectedRequests = requests.filter(
    (request) =>
      request.request_status === "rejected",
  ).length;

  const cancelledRequests = requests.filter(
    (request) =>
      request.request_status === "cancelled",
  ).length;

  const expiredRequests = requests.filter(
    (request) =>
      request.request_status === "expired",
  ).length;

  /* =========================================================
     HELPERS
     ========================================================= */

  function formatDate(date: string | null) {
    if (!date) {
      return text.notSpecified;
    }

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      },
    );
  }

  function formatTime(time: string | null) {
    if (!time) {
      return text.notSpecified;
    }

    const parts = time.split(":");
    const hour = Number(parts[0]);
    const minute = parts[1] ?? "00";

    if (Number.isNaN(hour)) {
      return time;
    }

    const suffix = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${displayHour}:${minute} ${suffix}`;
  }

  function getProviderStatus(provider: ProviderRow) {
    if (provider.work_status === "busy") {
      return "BUSY";
    }

    if (
      provider.is_available === true &&
      provider.work_status === "available"
    ) {
      return "AVAILABLE";
    }

    return "UNAVAILABLE";
  }

  function getProviderStatusLabel(status: string) {
    if (status === "AVAILABLE") {
      return text.available;
    }

    if (status === "BUSY") {
      return isMarathi ? "व्यस्त" : "Busy";
    }

    return text.unavailable;
  }

  function getRequestStatusLabel(status: string) {
    switch (status) {
      case "pending":
        return text.pending;

      case "provider_assigned":
        return isMarathi ? "नियुक्त" : "Assigned";

      case "accepted":
        return isMarathi ? "स्वीकृत" : "Accepted";

      case "scheduled":
        return isMarathi ? "शेड्यूल केले" : "Scheduled";

      case "in_progress":
        return isMarathi ? "काम सुरू" : "In Progress";

      case "completed":
        return text.completed;

      case "rejected":
        return text.rejected;

      case "cancelled":
        return text.cancelled;

      case "expired":
        return text.expired;

      default:
        return status;
    }
  }

  function getRequestStatusClasses(status: string) {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";

      case "accepted":
      case "provider_assigned":
      case "scheduled":
      case "in_progress":
        return "bg-blue-100 text-blue-800";

      case "completed":
        return "bg-green-100 text-green-800";

      case "rejected":
      case "cancelled":
      case "expired":
        return "bg-red-100 text-red-800";

      default:
        return "bg-muted text-foreground";
    }
  }

  function getProviderStatusClasses(status: string) {
    switch (status) {
      case "AVAILABLE":
        return "bg-green-100 text-green-800";

      case "BUSY":
        return "bg-orange-100 text-orange-800";

      default:
        return "bg-muted text-foreground";
    }
  }

  /* =========================================================
     FILTERED PROVIDERS
     ========================================================= */

  const filteredProviders = useMemo(() => {
    const search = providerSearch.trim().toLowerCase();

    return allProviders.filter((provider) => {
      const status = getProviderStatus(provider);

      const matchesSearch =
        !search ||
        provider.full_name.toLowerCase().includes(search) ||
        provider.phone.toLowerCase().includes(search) ||
        provider.profession.toLowerCase().includes(search) ||
        (provider.area ?? "").toLowerCase().includes(search) ||
        provider.city.toLowerCase().includes(search);

      const matchesFilter =
        providerFilter === "all" ||
        (providerFilter === "available" &&
          status === "AVAILABLE") ||
        (providerFilter === "busy" &&
          status === "BUSY") ||
        (providerFilter === "unavailable" &&
          status === "UNAVAILABLE");

      return matchesSearch && matchesFilter;
    });
  }, [
    allProviders,
    providerSearch,
    providerFilter,
  ]);

  /* =========================================================
     FILTERED REQUESTS
     ========================================================= */

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      switch (requestFilter) {
        case "active":
          return (
            request.request_status === "pending" ||
            request.request_status === "provider_assigned" ||
            request.request_status === "accepted" ||
            request.request_status === "scheduled" ||
            request.request_status === "in_progress"
          );

        case "completed":
          return request.request_status === "completed";

        case "cancelled":
          return request.request_status === "cancelled";

        case "rejected":
          return request.request_status === "rejected";

        case "expired":
          return request.request_status === "expired";

        default:
          return true;
      }
    });
  }, [requests, requestFilter]);

  /* =========================================================
     PAGE
     ========================================================= */

  return (
    <main className="min-h-screen w-full bg-background p-4 sm:p-6">
      <div className="mx-auto w-full max-w-7xl">
        {/* HEADER */}
        <div className="rounded-3xl border bg-card p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-medium text-primary">
                {text.admin}
              </p>

              <h1 className="mt-1 text-3xl font-bold tracking-tight">
                {text.dashboard}
              </h1>

              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                {text.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={refreshDashboard}
                disabled={isRefreshing}
                className="rounded-lg border px-4 py-2 text-sm font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRefreshing ? text.refreshing : text.refresh}
              </button>

              <Link
                to="/auth"
                className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted"
              >
                {text.exit}
              </Link>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full bg-green-100 px-3 py-1 font-semibold text-green-800">
              {text.liveMonitoring}
            </span>

            <span>{text.autoRefresh}</span>
          </div>
        </div>

        {/* PROFILE CHECKING */}
        {isProfileLoading ? (
          <div className="mt-8 rounded-xl border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {text.checkingAccess}
            </p>
          </div>
        ) : null}

        {/* PROFILE ERROR */}
        {isProfileError ? (
          <div className="mt-8 rounded-xl border border-destructive/30 bg-destructive/5 p-6">
            <h2 className="font-semibold text-destructive">
              {text.unableVerify}
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              {text.loginMessage}
            </p>
          </div>
        ) : null}

        {/* ACCESS DENIED */}
        {!isProfileLoading &&
        !isProfileError &&
        profile &&
        !isAdmin ? (
          <div className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-3xl">
              🔒
            </div>

            <h2 className="mt-4 text-2xl font-bold">
              {text.accessDenied}
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
              {text.adminOnly}
            </p>

            <p className="mt-4 text-xs text-muted-foreground">
              {text.currentRole}:{" "}
              <span className="font-semibold">
                {profile.role ?? text.unknown}
              </span>
            </p>

            <Link
              to="/auth"
              className="mt-6 inline-flex rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              {text.backLogin}
            </Link>
          </div>
        ) : null}

        {/* ADMIN CONTENT */}
        {!isProfileLoading &&
        !isProfileError &&
        isAdmin ? (
          <>
            {/* WELCOME */}
            <div className="mt-8 rounded-2xl border bg-card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    {text.welcome},{" "}
                    {profile.full_name ?? "Admin"}
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {text.signedAdmin}
                  </p>
                </div>

                <div className="w-fit rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
                  {text.adminVerified}
                </div>
              </div>
            </div>

            {/* PLATFORM STATISTICS */}
            <section className="mt-8">
              <div>
                <h2 className="text-xl font-bold">
                  {text.platformOverview}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {text.platformStatus}
                </p>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
                <StatCard
                  label={text.totalProviders}
                  value={
                    isAllProvidersLoading
                      ? "..."
                      : totalProviders
                  }
                />

                <StatCard
                  label={text.verifiedProviders}
                  value={
                    isAllProvidersLoading
                      ? "..."
                      : verifiedProviders
                  }
                />

                <StatCard
                  label={text.pendingProviders}
                  value={
                    isAllProvidersLoading
                      ? "..."
                      : pendingProvidersCount
                  }
                />

                <StatCard
                  label={text.availableProviders}
                  value={
                    isAllProvidersLoading
                      ? "..."
                      : availableProviders
                  }
                />

                <StatCard
                  label={text.busyProviders}
                  value={
                    isAllProvidersLoading
                      ? "..."
                      : busyProviders
                  }
                />

                <StatCard
                  label={text.rejectedProviders}
                  value={
                    isAllProvidersLoading
                      ? "..."
                      : rejectedProviders
                  }
                />
              </div>
            </section>

            {/* REQUEST STATISTICS */}
            <section className="mt-8">
              <div>
                <h2 className="text-xl font-bold">
                  {text.requestStatistics}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {text.requestLifecycle}
                </p>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                <StatCard
                  label={text.total}
                  value={
                    isRequestsLoading
                      ? "..."
                      : totalRequests
                  }
                />

                <StatCard
                  label={text.pending}
                  value={
                    isRequestsLoading
                      ? "..."
                      : pendingRequests
                  }
                />

                <StatCard
                  label={text.acceptedActive}
                  value={
                    isRequestsLoading
                      ? "..."
                      : acceptedRequests
                  }
                />

                <StatCard
                  label={text.completed}
                  value={
                    isRequestsLoading
                      ? "..."
                      : completedRequests
                  }
                />

                <StatCard
                  label={text.rejected}
                  value={
                    isRequestsLoading
                      ? "..."
                      : rejectedRequests
                  }
                />

                <StatCard
                  label={text.cancelled}
                  value={
                    isRequestsLoading
                      ? "..."
                      : cancelledRequests
                  }
                />

                <StatCard
                  label={text.expired}
                  value={
                    isRequestsLoading
                      ? "..."
                      : expiredRequests
                  }
                />
              </div>
            </section>

            {/* PROVIDER VERIFICATION */}
            <section className="mt-8">
              <div className="rounded-3xl border bg-card p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-xl font-bold">
                      {text.verification}
                    </h2>

                    <p className="mt-2 text-sm text-muted-foreground">
                      {text.verificationDescription}
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-yellow-100 px-3 py-1 text-sm font-semibold text-yellow-800">
                    {pendingProviders.length}{" "}
                    {text.pendingLabel}
                  </span>
                </div>

                {isPendingProvidersLoading ? (
                  <div className="mt-6 rounded-2xl border border-dashed p-8 text-center">
                    <p className="font-semibold">
                      {text.loadingPending}
                    </p>
                  </div>
                ) : null}

                {isPendingProvidersError ? (
                  <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
                    <p className="font-semibold text-destructive">
                      {text.unablePending}
                    </p>

                    <p className="mt-2 text-sm text-muted-foreground">
                      {pendingProvidersError instanceof Error
                        ? pendingProvidersError.message
                        : text.somethingWrong}
                    </p>
                  </div>
                ) : null}

                {!isPendingProvidersLoading &&
                !isPendingProvidersError &&
                pendingProviders.length === 0 ? (
                  <div className="mt-6 rounded-2xl border border-dashed p-8 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted text-2xl">
                      ✓
                    </div>

                    <h3 className="mt-4 text-xl font-semibold">
                      {text.noPending}
                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">
                      {text.allReviewed}
                    </p>
                  </div>
                ) : null}

                {!isPendingProvidersLoading &&
                !isPendingProvidersError &&
                pendingProviders.length > 0 ? (
                  <div className="mt-6 space-y-5">
                    {pendingProviders.map((provider) => (
                      <div
                        key={provider.id}
                        className="overflow-hidden rounded-2xl border bg-background"
                      >
                        <div className="p-6">
                          <div className="flex flex-col gap-6 lg:flex-row">
                            <div className="shrink-0">
                              {provider.profileImageUrl ? (
                                <img
                                  src={provider.profileImageUrl}
                                  alt={provider.fullName}
                                  className="h-28 w-28 rounded-2xl object-cover"
                                />
                              ) : (
                                <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-muted text-4xl">
                                  👤
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                  <h3 className="text-xl font-bold">
                                    {provider.fullName}
                                  </h3>

                                  <p className="mt-1 font-medium text-primary">
                                    {provider.profession}
                                  </p>
                                </div>

                                <span className="w-fit rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-yellow-800">
                                  {provider.verificationStatus ??
                                    "pending"}
                                </span>
                              </div>

                              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                <DetailItem
                                  label={text.phone}
                                  value={provider.phone}
                                />

                                <DetailItem
                                  label={text.area}
                                  value={
                                    provider.area ??
                                    text.notSpecified
                                  }
                                />

                                <DetailItem
                                  label={text.city}
                                  value={provider.city}
                                />

                                <DetailItem
                                  label={text.experience}
                                  value={
                                    provider.experienceYears !==
                                    null
                                      ? `${provider.experienceYears} ${text.years}`
                                      : text.notSpecified
                                  }
                                />

                                <DetailItem
                                  label={text.charge}
                                  value={
                                    provider.approximateCharge !==
                                    null
                                      ? `₹${provider.approximateCharge}`
                                      : text.notSpecified
                                  }
                                />

                                <DetailItem
                                  label={text.availability}
                                  value={
                                    provider.isAvailable
                                      ? text.available
                                      : text.unavailable
                                  }
                                />
                              </div>
                            </div>
                          </div>

                          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                            <button
                              type="button"
                              disabled={
                                isProviderActionRunning
                              }
                              onClick={() => {
                                const confirmed =
                                  window.confirm(
                                    isMarathi
                                      ? `${provider.fullName} यांचा सेवा प्रदाता अर्ज नाकारायचा आहे का?`
                                      : `Reject ${provider.fullName}'s provider application?`,
                                  );

                                if (confirmed) {
                                  rejectMutation.mutate(
                                    provider.id,
                                  );
                                }
                              }}
                              className="rounded-lg border border-destructive/40 px-5 py-2.5 text-sm font-semibold text-destructive transition hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {rejectMutation.isPending &&
                              rejectMutation.variables ===
                                provider.id
                                ? text.rejecting
                                : text.reject}
                            </button>

                            <button
                              type="button"
                              disabled={
                                isProviderActionRunning
                              }
                              onClick={() => {
                                const confirmed =
                                  window.confirm(
                                    isMarathi
                                      ? `${provider.fullName} यांना KamSetu सेवा प्रदाता म्हणून सत्यापित करायचे आहे का?`
                                      : `Verify ${provider.fullName} as a KamSetu service provider?`,
                                  );

                                if (confirmed) {
                                  verifyMutation.mutate(
                                    provider.id,
                                  );
                                }
                              }}
                              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {verifyMutation.isPending &&
                              verifyMutation.variables ===
                                provider.id
                                ? text.verifying
                                : text.verifyProvider}
                            </button>
                          </div>

                          {verifyMutation.isError &&
                          verifyMutation.variables ===
                            provider.id ? (
                            <p className="mt-3 text-right text-sm text-destructive">
                              {verifyMutation.error instanceof
                              Error
                                ? verifyMutation.error.message
                                : text.unableVerifyProvider}
                            </p>
                          ) : null}

                          {rejectMutation.isError &&
                          rejectMutation.variables ===
                            provider.id ? (
                            <p className="mt-3 text-right text-sm text-destructive">
                              {rejectMutation.error instanceof
                              Error
                                ? rejectMutation.error.message
                                : text.unableRejectProvider}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>

            {/* ALL PROVIDERS */}
            <section className="mt-8 rounded-3xl border bg-card p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    {text.allProviders}
                  </h2>

                  <p className="mt-2 text-sm text-muted-foreground">
                    {text.allProvidersDescription}
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={providerSearch}
                    onChange={(event) =>
                      setProviderSearch(
                        event.target.value,
                      )
                    }
                    placeholder={
                      text.searchPlaceholder
                    }
                    className="w-full rounded-lg border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary sm:w-72"
                  />

                  <select
                    value={providerFilter}
                    onChange={(event) =>
                      setProviderFilter(
                        event.target.value as
                          | "all"
                          | "available"
                          | "busy"
                          | "unavailable",
                      )
                    }
                    className="rounded-lg border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="all">
                      {text.allStatus}
                    </option>

                    <option value="available">
                      {text.available}
                    </option>

                    <option value="busy">
                      {isMarathi
                        ? "व्यस्त"
                        : "Busy"}
                    </option>

                    <option value="unavailable">
                      {text.unavailable}
                    </option>
                  </select>
                </div>
              </div>

              {isAllProvidersLoading ? (
                <div className="mt-6 rounded-2xl border border-dashed p-8 text-center">
                  <p className="font-semibold">
                    {isMarathi
                      ? "सेवा प्रदाते लोड होत आहेत..."
                      : "Loading providers..."}
                  </p>
                </div>
              ) : null}

              {isAllProvidersError ? (
                <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
                  <p className="font-semibold text-destructive">
                    {isMarathi
                      ? "सेवा प्रदाते लोड करता आले नाहीत"
                      : "Unable to load providers"}
                  </p>

                  <p className="mt-2 text-sm text-muted-foreground">
                    {allProvidersError instanceof Error
                      ? allProvidersError.message
                      : text.somethingWrong}
                  </p>
                </div>
              ) : null}

              {!isAllProvidersLoading &&
              !isAllProvidersError ? (
                <>
                  <div className="mt-5 text-sm text-muted-foreground">
                    {text.showing}{" "}
                    <span className="font-semibold text-foreground">
                      {filteredProviders.length}
                    </span>{" "}
                    {text.of}{" "}
                    <span className="font-semibold text-foreground">
                      {allProviders.length}
                    </span>{" "}
                    {text.providers}
                  </div>

                  {filteredProviders.length ===
                  0 ? (
                    <div className="mt-6 rounded-2xl border border-dashed p-8 text-center">
                      <p className="font-semibold">
                        {text.noProviders}
                      </p>

                      <p className="mt-2 text-sm text-muted-foreground">
                        {text.trySearch}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 grid gap-4 lg:grid-cols-2">
                      {filteredProviders.map(
                        (provider) => {
                          const providerStatus =
                            getProviderStatus(
                              provider,
                            );

                          return (
                            <div
                              key={provider.id}
                              className="rounded-2xl border bg-background p-5 transition hover:shadow-sm"
                            >
                              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                <div className="flex gap-4">
                                  {provider.profile_image_url ? (
                                    <img
                                      src={
                                        provider.profile_image_url
                                      }
                                      alt={
                                        provider.full_name
                                      }
                                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-muted text-2xl">
                                      👤
                                    </div>
                                  )}

                                  <div>
                                    <h3 className="text-lg font-bold">
                                      {provider.full_name}
                                    </h3>

                                    <p className="mt-1 text-sm font-medium text-primary">
                                      {provider.profession}
                                    </p>

                                    <p className="mt-1 text-xs text-muted-foreground">
                                      {provider.area ??
                                        text.areaNotSpecified}{" "}
                                      • {provider.city}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                  <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                      provider.verification_status ===
                                      "verified"
                                        ? "bg-green-100 text-green-800"
                                        : provider.verification_status ===
                                            "rejected"
                                          ? "bg-red-100 text-red-800"
                                          : "bg-yellow-100 text-yellow-800"
                                    }`}
                                  >
                                    {provider.verification_status ??
                                      "pending"}
                                  </span>

                                  <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getProviderStatusClasses(
                                      providerStatus,
                                    )}`}
                                  >
                                    {getProviderStatusLabel(
                                      providerStatus,
                                    )}
                                  </span>
                                </div>
                              </div>

                              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                                <DetailItem
                                  label={text.phone}
                                  value={
                                    provider.phone
                                  }
                                />

                                <DetailItem
                                  label={
                                    text.experience
                                  }
                                  value={
                                    provider.experience_years !==
                                    null
                                      ? `${provider.experience_years} ${text.years}`
                                      : text.notSpecified
                                  }
                                />

                                <DetailItem
                                  label={text.rating}
                                  value={
                                    provider.rating !=
                                    null
                                      ? `${Number(
                                          provider.rating,
                                        ).toFixed(1)} / 5`
                                      : text.noRatings
                                  }
                                />

                                <DetailItem
                                  label={
                                    text.completedJobs
                                  }
                                  value={String(
                                    provider.completed_jobs ??
                                      0,
                                  )}
                                />
                              </div>

                              <div className="mt-5 rounded-xl bg-muted/40 p-4">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    {text.charge}
                                  </span>

                                  <span className="font-bold">
                                    {provider.approximate_charge !=
                                    null
                                      ? `₹${provider.approximate_charge}`
                                      : text.notSpecified}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        },
                      )}
                    </div>
                  )}
                </>
              ) : null}
            </section>

            {/* REQUEST HISTORY */}
            <section className="mt-8 rounded-3xl border bg-card p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    {text.serviceRequests}
                  </h2>

                  <p className="mt-2 text-sm text-muted-foreground">
                    {text.requestsDescription}
                  </p>
                </div>

                <select
                  value={requestFilter}
                  onChange={(event) =>
                    setRequestFilter(
                      event.target.value as
                        | "all"
                        | "active"
                        | "completed"
                        | "cancelled"
                        | "rejected"
                        | "expired",
                    )
                  }
                  className="rounded-lg border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="all">
                    {text.allRequests}
                  </option>

                  <option value="active">
                    {text.active}
                  </option>

                  <option value="completed">
                    {text.completed}
                  </option>

                  <option value="cancelled">
                    {text.cancelled}
                  </option>

                  <option value="rejected">
                    {text.rejected}
                  </option>

                  <option value="expired">
                    {text.expired}
                  </option>
                </select>
              </div>

              {isRequestsLoading ? (
                <div className="mt-6 rounded-2xl border border-dashed p-8 text-center">
                  <p className="font-semibold">
                    {text.loadingRequests}
                  </p>
                </div>
              ) : null}

              {isRequestsError ? (
                <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
                  <p className="font-semibold text-destructive">
                    {text.unableRequests}
                  </p>

                  <p className="mt-2 text-sm text-muted-foreground">
                    {requestsError instanceof Error
                      ? requestsError.message
                      : text.somethingWrong}
                  </p>
                </div>
              ) : null}

              {!isRequestsLoading &&
              !isRequestsError ? (
                <>
                  <div className="mt-5 text-sm text-muted-foreground">
                    {text.showing}{" "}
                    <span className="font-semibold text-foreground">
                      {filteredRequests.length}
                    </span>{" "}
                    {text.request.toLowerCase()}
                  </div>

                  {filteredRequests.length ===
                  0 ? (
                    <div className="mt-6 rounded-2xl border border-dashed p-8 text-center">
                      <p className="font-semibold">
                        {text.noRequests}
                      </p>

                      <p className="mt-2 text-sm text-muted-foreground">
                        {text.noRequestsFilter}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 space-y-4">
                      {filteredRequests.map(
                        (request) => (
                          <div
                            key={request.id}
                            className="rounded-2xl border bg-background p-5"
                          >
                            {/* REQUEST HEADER */}
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <p className="font-semibold">
                                  {text.request} #
                                  {request.id.slice(
                                    0,
                                    8,
                                  )}
                                </p>

                                <p className="mt-1 text-sm text-muted-foreground">
                                  {text.created}:{" "}
                                  {new Date(
                                    request.created_at,
                                  ).toLocaleString(
                                    "en-IN",
                                  )}
                                </p>
                              </div>

                              <span
                                className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${getRequestStatusClasses(
                                  request.request_status,
                                )}`}
                              >
                                {getRequestStatusLabel(
                                  request.request_status,
                                )}
                              </span>
                            </div>

                            {/* CUSTOMER */}
                            <div className="mt-5 rounded-xl border bg-card p-4">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                {text.customer}
                              </p>

                              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                                <DetailItem
                                  label={text.name}
                                  value={
                                    request.customer_name ??
                                    text.notAvailable
                                  }
                                />

                                <DetailItem
                                  label={text.mobile}
                                  value={
                                    request.customer_phone ??
                                    text.notAvailable
                                  }
                                />
                              </div>
                            </div>

                            {/* OTHER PERSON */}
                            {request.booking_for ===
                            "other" ? (
                              <div className="mt-4 rounded-xl border bg-card p-4">
                                <div className="flex items-center gap-2">
                                  <span className="text-lg">
                                    👥
                                  </span>

                                  <p className="font-semibold">
                                    {text.bookingForSomeone}
                                  </p>
                                </div>

                                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                  <DetailItem
                                    label={text.personName}
                                    value={
                                      request.other_person_name ??
                                      text.notAvailable
                                    }
                                  />

                                  <DetailItem
                                    label={text.mobile}
                                    value={
                                      request.other_person_phone ??
                                      text.notAvailable
                                    }
                                  />

                                  <DetailItem
                                    label={text.address}
                                    value={
                                      request.other_person_address ??
                                      text.notAvailable
                                    }
                                  />

                                  <DetailItem
                                    label={text.landmark}
                                    value={
                                      request.other_person_landmark ??
                                      text.notSpecified
                                    }
                                  />

                                  <DetailItem
                                    label={text.notes}
                                    value={
                                      request.other_person_notes ??
                                      text.notSpecified
                                    }
                                  />
                                </div>
                              </div>
                            ) : null}

                            {/* REQUEST DETAILS */}
                            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                              <DetailItem
                                label={text.requestedDate}
                                value={formatDate(
                                  request.preferred_date,
                                )}
                              />

                              <DetailItem
                                label={text.requestedTime}
                                value={formatTime(
                                  request.preferred_time,
                                )}
                              />

                              <DetailItem
                                label={text.payment}
                                value={text.cashCod}
                              />

                              <DetailItem
                                label={text.providerId}
                                value={
                                  request.provider_id ??
                                  text.notAssigned
                                }
                              />
                            </div>

                            {/* ADDRESS */}
                            <div className="mt-5 rounded-xl border bg-card p-4">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                {text.serviceLocation}
                              </p>

                              <p className="mt-2 text-sm">
                                {request.customer_address ??
                                  text.notAvailable}
                              </p>

                              {request.latitude !== null &&
                              request.longitude !== null ? (
                                <p className="mt-2 text-xs text-muted-foreground">
                                  {text.coordinates}:{" "}
                                  {request.latitude.toFixed(6)}
                                  ,{" "}
                                  {request.longitude.toFixed(6)}
                                </p>
                              ) : null}

                              {request.google_maps_url ? (
                                <a
                                  href={
                                    request.google_maps_url
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                                >
                                  {text.openMaps}
                                </a>
                              ) : null}
                            </div>

                            {/* PROBLEM */}
                            {request.problem_description ? (
                              <div className="mt-4 rounded-xl border bg-card p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                  {text.problemNotes}
                                </p>

                                <p className="mt-2 text-sm">
                                  {request.problem_description}
                                </p>
                              </div>
                            ) : null}

                            {/* REASON */}
                            {request.decline_reason ? (
                              <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-xs font-semibold uppercase tracking-wide text-destructive">
                                    {text.reason}
                                  </p>

                                  {request.cancelled_by ? (
                                    <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-[11px] font-semibold text-destructive">
                                      {text.by}:{" "}
                                      {
                                        request.cancelled_by
                                      }
                                    </span>
                                  ) : null}
                                </div>

                                <p className="mt-2 text-sm">
                                  {request.decline_reason}
                                </p>
                              </div>
                            ) : null}

                            {/* EXPIRY */}
                            {request.request_status ===
                              "expired" &&
                            request.expires_at ? (
                              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                                  {text.requestExpired}
                                </p>

                                <p className="mt-1 text-sm text-red-800">
                                  {text.timeoutReason}
                                </p>
                              </div>
                            ) : null}
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </>
              ) : null}
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}

/* =========================================================
   STAT CARD
   ========================================================= */

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 transition hover:shadow-sm">
      <p className="text-sm text-muted-foreground">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-foreground">
        {value}
      </p>
    </div>
  );
}

/* =========================================================
   DETAIL ITEM
   ========================================================= */

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-foreground">
        {value}
      </p>
    </div>
  );
}
import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";
import { DEFAULT_CITY } from "./catalog";
import { describeError } from "./backend";

import type {
  NewServiceRequestInput,
  ServiceCategory,
  ServiceProblem,
  ServiceProvider,
  ServiceRequest,
  ServiceRequestStatus,
} from "./types";

/* =========================================================
   HELPERS
   ========================================================= */

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getCategoryAccent(
  slug: string,
): ServiceCategory["accent"] {
  switch (slug) {
    case "plumbing":
      return "terra";

    case "ac-repairing":
      return "jewel";

    case "fan-repairing":
      return "saffron";

    case "electricity-issue":
      return "ink";

    case "cooler-repairing":
      return "terra-deep";

    default:
      return "terra";
  }
}

function mapCategory(row: {
  id: number | string;
  name: string;
  slug: string;
  description?: string | null;
}): ServiceCategory {
  return {
    id: String(row.id),
    name: row.name,
    slug: row.slug,
    tagline: row.description ?? "",
    accent: getCategoryAccent(row.slug),
  };
}

function mapProblem(
  row: {
    id: number | string;
    name: string;
    category_id: number | string;
  },
  categorySlug: string,
): ServiceProblem {
  return {
    id: String(row.id),
    slug: slugify(row.name),
    categorySlug,
    name: row.name,
  };
}

function mapProvider(row: {
  id: string;
  full_name: string;
  phone: string;
  profession: string;
  city: string;
  area: string | null;
  experience_years: number | null;
  is_available: boolean | null;
  work_status?: string | null;
  approximate_charge: number | string | null;
  rating: number | string | null;
  verification_status: string | null;
  profile_image_url: string | null;
}): ServiceProvider {
  const workStatus =
    row.work_status === "busy"
      ? "busy"
      : "available";

  return {
    id: row.id,
    name: row.full_name,
    profession: row.profession,
    area: row.area ?? "",
    city: row.city,
    experienceYears: Number(
      row.experience_years ?? 0,
    ),
    availability:
      workStatus === "busy"
        ? "Currently busy"
        : row.is_available
          ? "Available now"
          : "Currently unavailable",
    isAvailable:
      Boolean(row.is_available) &&
      workStatus === "available",
    workStatus,
    approxCharge: Number(
      row.approximate_charge ?? 0,
    ),
    rating:
      row.rating === null
        ? null
        : Number(row.rating),
    isVerified:
      row.verification_status === "verified",
    phone: row.phone ?? "",
    photoUrl:
      row.profile_image_url ?? null,
  };
}

function mapRequestStatus(
  value: string,
): ServiceRequestStatus {
  switch (value) {
    case "accepted":
    case "provider_assigned":
    case "scheduled":
      return "accepted";

    case "in_progress":
      return "in_progress";

    case "completed":
      return "completed";

    case "cancelled":
      return "cancelled";

    case "rejected":
      return "rejected";

    case "expired":
      return "expired";

    case "pending":
    default:
      return "pending";
  }
}

function mapPaymentMethod(
  value: string,
): ServiceRequest["paymentMethod"] {
  switch (value) {
    case "UPI":
      return "upi";

    case "COD":
    default:
      return "cash";
  }
}

function createGoogleMapsUrl(
  latitude?: number | null,
  longitude?: number | null,
): string | null {
  if (
    latitude === null ||
    latitude === undefined ||
    longitude === null ||
    longitude === undefined
  ) {
    return null;
  }

  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

function isFutureDateTime(
  preferredDate?: string | null,
  preferredTime?: string | null,
): boolean {
  if (!preferredDate || !preferredTime) {
    return false;
  }

  const selected = new Date(
    `${preferredDate}T${preferredTime}`,
  );

  return (
    !Number.isNaN(selected.getTime()) &&
    selected.getTime() > Date.now()
  );
}

/* =========================================================
   AUTHENTICATED USER HELPER
   ========================================================= */

async function getAuthenticatedUser() {
  const {
    data: sessionData,
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw new Error(
      `Unable to read your login session: ${sessionError.message}`,
    );
  }

  let session = sessionData.session;

  if (!session) {
    const {
      data: refreshData,
      error: refreshError,
    } =
      await supabase.auth.refreshSession();

    if (refreshError) {
      throw new Error(
        `Your login session has expired. Please login again.`,
      );
    }

    session = refreshData.session;
  }

  if (!session?.user) {
    return null;
  }

  const {
    data: { user },
    error: userError,
  } =
    await supabase.auth.getUser();

  if (userError) {
    throw new Error(
      `Unable to verify your login session: ${userError.message}`,
    );
  }

  return user;
}

/* =========================================================
   EXTENDED REQUEST INPUT
   ========================================================= */

type ExtendedServiceRequestInput =
  NewServiceRequestInput & {
    preferredDate?: string;
    preferredTime?: string;

    /* NEW: edited customer details */
    customerName?: string | null;
    customerPhone?: string | null;

    latitude?: number | null;
    longitude?: number | null;
    googleMapsUrl?: string | null;

    bookingFor?: "self" | "someone_else";

    otherPersonName?: string | null;
    otherPersonPhone?: string | null;
    otherPersonAddress?: string | null;
    otherPersonLandmark?: string | null;
    otherPersonNotes?: string | null;
  };

/* =========================================================
   SERVICE CATEGORIES
   ========================================================= */

async function fetchCategories(): Promise<
  ServiceCategory[]
> {
  const { data, error } = await supabase
    .from("service_categories")
    .select(
      "id, name, slug, description",
    )
    .eq("is_active", true)
    .order("id", {
      ascending: true,
    });

  if (error) {
    throw new Error(
      `Unable to load service categories: ${error.message}`,
    );
  }

  return (data ?? []).map(mapCategory);
}

export const categoriesQuery = () =>
  queryOptions({
    queryKey: [
      "service_categories",
    ],
    queryFn: fetchCategories,
  });

/* =========================================================
   SERVICE PROBLEMS
   ========================================================= */

async function fetchProblems(
  categorySlug: string,
): Promise<ServiceProblem[]> {
  const {
    data: category,
    error: categoryError,
  } = await supabase
    .from("service_categories")
    .select("id, slug")
    .eq("slug", categorySlug)
    .eq("is_active", true)
    .maybeSingle();

  if (categoryError) {
    throw new Error(
      `Unable to find service category: ${categoryError.message}`,
    );
  }

  if (!category) {
    return [];
  }

  const { data, error } = await supabase
    .from("service_problems")
    .select(
      "id, category_id, name",
    )
    .eq("category_id", category.id)
    .eq("is_active", true)
    .order("id", {
      ascending: true,
    });

  if (error) {
    throw new Error(
      `Unable to load service problems: ${error.message}`,
    );
  }

  return (data ?? []).map((row) =>
    mapProblem(
      row,
      category.slug,
    ),
  );
}

export const problemsQuery = (
  categorySlug: string,
) =>
  queryOptions({
    queryKey: [
      "service_problems",
      categorySlug,
    ],
    queryFn: () =>
      fetchProblems(categorySlug),
    retry: false,
  });

/* =========================================================
   SERVICE PROVIDERS
   ========================================================= */

async function fetchProviders(
  categorySlug: string,
  problemSlug: string,
): Promise<ServiceProvider[]> {
  const {
    data: category,
    error: categoryError,
  } = await supabase
    .from("service_categories")
    .select("id, slug")
    .eq("slug", categorySlug)
    .eq("is_active", true)
    .maybeSingle();

  if (categoryError) {
    throw new Error(
      `Unable to find category: ${categoryError.message}`,
    );
  }

  if (!category) {
    return [];
  }

  const {
    data: problems,
    error: problemsError,
  } = await supabase
    .from("service_problems")
    .select(
      "id, category_id, name",
    )
    .eq("category_id", category.id)
    .eq("is_active", true);

  if (problemsError) {
    throw new Error(
      `Unable to find problem: ${problemsError.message}`,
    );
  }

  const problem = (
    problems ?? []
  ).find(
    (row) =>
      slugify(row.name) ===
      problemSlug,
  );

  if (!problem) {
    return [];
  }

  const {
    data: providerServices,
    error: providerServicesError,
  } = await supabase
    .from("provider_services")
    .select("provider_id")
    .eq(
      "problem_id",
      problem.id,
    );

  if (providerServicesError) {
    throw new Error(
      `Unable to find service providers: ${providerServicesError.message}`,
    );
  }

  const providerIds = [
    ...new Set(
      (providerServices ?? []).map(
        (row) => row.provider_id,
      ),
    ),
  ];

  if (providerIds.length === 0) {
    return [];
  }

  const {
    data: providers,
    error: providersError,
  } = await supabase
    .from("service_providers")
    .select(
      `
      id,
      full_name,
      phone,
      profession,
      city,
      area,
      experience_years,
      is_available,
      work_status,
      approximate_charge,
      rating,
      verification_status,
      profile_image_url
      `,
    )
    .in(
      "id",
      providerIds,
    )
    .eq(
      "city",
      DEFAULT_CITY,
    )
    .eq(
      "is_available",
      true,
    )
    .eq(
      "verification_status",
      "verified",
    )
    .eq(
      "work_status",
      "available",
    )
    .order("rating", {
      ascending: false,
      nullsFirst: false,
    });

  if (providersError) {
    throw new Error(
      `Unable to load providers: ${providersError.message}`,
    );
  }

  return (providers ?? []).map(
    mapProvider,
  );
}

export const providersQuery = (
  categorySlug: string,
  problemSlug: string,
) =>
  queryOptions({
    queryKey: [
      "service_providers",
      categorySlug,
      problemSlug,
    ],
    queryFn: () =>
      fetchProviders(
        categorySlug,
        problemSlug,
      ),
    retry: false,
  });

/* =========================================================
   SINGLE PROVIDER
   ========================================================= */

async function fetchProvider(
  providerId: string,
): Promise<ServiceProvider> {
  const { data, error } =
    await supabase
      .from("service_providers")
      .select(
        `
        id,
        full_name,
        phone,
        profession,
        city,
        area,
        experience_years,
        is_available,
        work_status,
        approximate_charge,
        rating,
        verification_status,
        profile_image_url
        `,
      )
      .eq(
        "id",
        providerId,
      )
      .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to load provider: ${error.message}`,
    );
  }

  if (!data) {
    throw new Error(
      "Service provider not found.",
    );
  }

  return mapProvider(data);
}

export const providerQuery = (
  providerId: string,
) =>
  queryOptions({
    queryKey: [
      "service_provider",
      providerId,
    ],
    queryFn: () =>
      fetchProvider(
        providerId,
      ),
    retry: false,
  });

/* =========================================================
   CUSTOMER SERVICE REQUESTS
   ========================================================= */

async function fetchMyRequests(): Promise<
  ServiceRequest[]
> {
  const user =
    await getAuthenticatedUser();

  if (!user) {
    return [];
  }

  const {
    data: requests,
    error,
  } = await supabase
    .from("service_requests")
    .select(
      `
      id,
      created_at,
      request_status,
      payment_method,
      customer_address,
      problem_description,
      category_id,
      problem_id,
      provider_id,
      preferred_date,
      preferred_time,
      latitude,
      longitude,
      google_maps_url,

      customer_name,
      customer_phone,

      booking_for,
      other_person_name,
      other_person_phone,
      other_person_address,
      other_person_landmark,
      other_person_notes,
      decline_reason,
      cancelled_by
      `,
    )
    .eq(
      "customer_id",
      user.id,
    )
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    throw new Error(
      `Unable to load your requests: ${error.message}`,
    );
  }

  if (
    !requests ||
    requests.length === 0
  ) {
    return [];
  }

  const categoryIds = [
    ...new Set(
      requests.map(
        (request) =>
          request.category_id,
      ),
    ),
  ];

  const problemIds = [
    ...new Set(
      requests.map(
        (request) =>
          request.problem_id,
      ),
    ),
  ];

  const providerIds = [
    ...new Set(
      requests
        .map(
          (request) =>
            request.provider_id,
        )
        .filter(Boolean),
    ),
  ];

  const {
    data: categories,
    error: categoriesError,
  } = await supabase
    .from("service_categories")
    .select("id, name")
    .in(
      "id",
      categoryIds,
    );

  if (categoriesError) {
    throw new Error(
      `Unable to load request categories: ${categoriesError.message}`,
    );
  }

  const {
    data: problems,
    error: problemsError,
  } = await supabase
    .from("service_problems")
    .select("id, name")
    .in(
      "id",
      problemIds,
    );

  if (problemsError) {
    throw new Error(
      `Unable to load request problems: ${problemsError.message}`,
    );
  }

  let providers:
    | {
        id: string;
        full_name: string;
        approximate_charge:
          | number
          | string
          | null;
      }[]
    | null = [];

  if (
    providerIds.length > 0
  ) {
    const {
      data,
      error: providersError,
    } =
      await supabase
        .from("service_providers")
        .select(
          "id, full_name, approximate_charge",
        )
        .in(
          "id",
          providerIds,
        );

    if (providersError) {
      throw new Error(
        `Unable to load request providers: ${providersError.message}`,
      );
    }

    providers = data;
  }

  const categoryMap =
    new Map(
      (categories ?? []).map(
        (item) => [
          String(item.id),
          item.name,
        ],
      ),
    );

  const problemMap =
    new Map(
      (problems ?? []).map(
        (item) => [
          String(item.id),
          item.name,
        ],
      ),
    );

  const providerMap =
    new Map(
      (providers ?? []).map(
        (item) => [
          item.id,
          item,
        ],
      ),
    );

  return requests.map(
    (request) => {
      const provider =
        request.provider_id
          ? providerMap.get(
              request.provider_id,
            )
          : undefined;

      return {
        id: request.id,

        createdAt:
          request.created_at,

        status:
          mapRequestStatus(
            request.request_status,
          ),

        paymentMethod:
          mapPaymentMethod(
            request.payment_method,
          ),

        address:
          request.customer_address ??
          "",

        notes:
          request.problem_description ??
          null,

        preferredDate:
          request.preferred_date ??
          null,

        preferredTime:
          request.preferred_time ??
          null,

        latitude:
          request.latitude ??
          null,

        longitude:
          request.longitude ??
          null,

        googleMapsUrl:
          request.google_maps_url ??
          createGoogleMapsUrl(
            request.latitude,
            request.longitude,
          ),

        /* NEW */
        customerName:
          request.customer_name ??
          null,

        customerPhone:
          request.customer_phone ??
          null,

        bookingFor:
          request.booking_for ===
          "someone_else"
            ? "other"
            : "self",

        otherPersonName:
          request.other_person_name ??
          null,

        otherPersonPhone:
          request.other_person_phone ??
          null,

        otherPersonAddress:
          request.other_person_address ??
          null,

        otherPersonLandmark:
          request.other_person_landmark ??
          null,

        otherPersonNotes:
          request.other_person_notes ??
          null,

        declineReason:
          request.decline_reason ??
          null,

        cancelledBy:
          request.cancelled_by ??
          null,

        categoryName:
          categoryMap.get(
            String(
              request.category_id,
            ),
          ) ??
          "Unknown service",

        problemName:
          problemMap.get(
            String(
              request.problem_id,
            ),
          ) ??
          "Unknown problem",

        providerName:
          provider?.full_name ??
          "Provider not assigned",

        approxCharge:
          provider?.approximate_charge ==
          null
            ? null
            : Number(
                provider.approximate_charge,
              ),
      };
    },
  );
}

export const myRequestsQuery = () =>
  queryOptions({
    queryKey: [
      "service_requests",
      "mine",
    ],
    queryFn:
      fetchMyRequests,
    retry: false,
  });

/* =========================================================
   CURRENT PROVIDER ID
   ========================================================= */

async function getCurrentProviderId(): Promise<
  string | null
> {
  const user =
    await getAuthenticatedUser();

  if (!user) {
    return null;
  }

  const {
    data: provider,
    error: providerError,
  } =
    await supabase
      .from("service_providers")
      .select(
        `
        id,
        verification_status,
        is_available,
        work_status
        `,
      )
      .eq(
        "auth_user_id",
        user.id,
      )
      .maybeSingle();

  if (providerError) {
    throw new Error(
      `Unable to identify your service provider account: ${providerError.message}`,
    );
  }

  if (!provider) {
    throw new Error(
      "Your service provider profile was not found. Please contact admin if your provider account is missing.",
    );
  }

  if (
    provider.verification_status !==
    "verified"
  ) {
    throw new Error(
      "Your service provider account is not verified yet.",
    );
  }

  return provider.id;
}

/* =========================================================
   PROVIDER SERVICE REQUESTS
   ========================================================= */

async function fetchProviderRequests(): Promise<
  ServiceRequest[]
> {
  const providerId =
    await getCurrentProviderId();

  if (!providerId) {
    return [];
  }

  const {
    data: requests,
    error,
  } = await supabase
    .from("service_requests")
    .select(
      `
      id,
      created_at,
      request_status,
      payment_method,
      customer_address,
      problem_description,
      category_id,
      problem_id,
      provider_id,
      customer_id,
      preferred_date,
      preferred_time,
      latitude,
      longitude,
      google_maps_url,

      customer_name,
      customer_phone,

      booking_for,
      other_person_name,
      other_person_phone,
      other_person_address,
      other_person_landmark,
      other_person_notes,
      decline_reason,
      cancelled_by
      `,
    )
    .eq(
      "provider_id",
      providerId,
    )
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    throw new Error(
      `Unable to load provider requests: ${error.message}`,
    );
  }

  if (
    !requests ||
    requests.length === 0
  ) {
    return [];
  }

  const categoryIds = [
    ...new Set(
      requests.map(
        (request) =>
          request.category_id,
      ),
    ),
  ];

  const problemIds = [
    ...new Set(
      requests.map(
        (request) =>
          request.problem_id,
      ),
    ),
  ];

  const customerIds = [
    ...new Set(
      requests
        .map(
          (request) =>
            request.customer_id,
        )
        .filter(Boolean),
    ),
  ];

  const {
    data: categories,
    error: categoriesError,
  } = await supabase
    .from("service_categories")
    .select("id, name")
    .in(
      "id",
      categoryIds,
    );

  if (categoriesError) {
    throw new Error(
      `Unable to load provider request categories: ${categoriesError.message}`,
    );
  }

  const {
    data: problems,
    error: problemsError,
  } = await supabase
    .from("service_problems")
    .select("id, name")
    .in(
      "id",
      problemIds,
    );

  if (problemsError) {
    throw new Error(
      `Unable to load provider request problems: ${problemsError.message}`,
    );
  }

  /* -------------------------------------------------------
     FALLBACK CUSTOMER PROFILE
     ------------------------------------------------------- */

  let customers:
    | {
        id: string;
        full_name: string | null;
        phone: string | null;
      }[]
    | null = [];

  if (
    customerIds.length > 0
  ) {
    const {
      data,
      error: customersError,
    } =
      await supabase
        .from("profiles")
        .select(
          "id, full_name, phone",
        )
        .in(
          "id",
          customerIds,
        );

    if (customersError) {
      throw new Error(
        `Unable to load request customers: ${customersError.message}`,
      );
    }

    customers = data;
  }

  const categoryMap =
    new Map(
      (categories ?? []).map(
        (item) => [
          String(item.id),
          item.name,
        ],
      ),
    );

  const problemMap =
    new Map(
      (problems ?? []).map(
        (item) => [
          String(item.id),
          item.name,
        ],
      ),
    );

  const customerMap =
    new Map(
      (customers ?? []).map(
        (item) => [
          item.id,
          item,
        ],
      ),
    );

  return requests.map(
    (request) => {
      const customer =
        request.customer_id
          ? customerMap.get(
              request.customer_id,
            )
          : undefined;

      /*
       * IMPORTANT:
       *
       * First use the name/mobile saved in THIS request.
       * This means if customer edited the name in the
       * request form, provider sees exactly that edited name.
       *
       * Old requests without customer_name/customer_phone
       * fall back to profiles.
       */

      const displayCustomerName =
        request.customer_name?.trim() ||
        customer?.full_name?.trim() ||
        "Customer";

      const displayCustomerPhone =
        request.customer_phone?.trim() ||
        customer?.phone?.trim() ||
        null;

      return {
        id: request.id,

        createdAt:
          request.created_at,

        status:
          mapRequestStatus(
            request.request_status,
          ),

        paymentMethod:
          mapPaymentMethod(
            request.payment_method,
          ),

        address:
          request.customer_address ??
          "",

        notes:
          request.problem_description ??
          null,

        preferredDate:
          request.preferred_date ??
          null,

        preferredTime:
          request.preferred_time ??
          null,

        latitude:
          request.latitude ??
          null,

        longitude:
          request.longitude ??
          null,

        googleMapsUrl:
          request.google_maps_url ??
          createGoogleMapsUrl(
            request.latitude,
            request.longitude,
          ),

        /* EXACT EDITED REQUEST NAME */
        customerName:
          displayCustomerName,

        /* EXACT EDITED REQUEST MOBILE */
        customerPhone:
          displayCustomerPhone,

        bookingFor:
          request.booking_for ===
            "someone_else" ||
          request.booking_for ===
            "other"
            ? "other"
            : "self",

        otherPersonName:
          request.other_person_name ??
          null,

        otherPersonPhone:
          request.other_person_phone ??
          null,

        otherPersonAddress:
          request.other_person_address ??
          null,

        otherPersonLandmark:
          request.other_person_landmark ??
          null,

        otherPersonNotes:
          request.other_person_notes ??
          null,

        declineReason:
          request.decline_reason ??
          null,

        cancelledBy:
          request.cancelled_by ??
          null,

        categoryName:
          categoryMap.get(
            String(
              request.category_id,
            ),
          ) ??
          "Unknown service",

        problemName:
          problemMap.get(
            String(
              request.problem_id,
            ),
          ) ??
          "Unknown problem",

        providerName:
          displayCustomerName,

        approxCharge:
          null,
      };
    },
  );
}

export const providerRequestsQuery =
  () =>
    queryOptions({
      queryKey: [
        "service_requests",
        "provider",
      ],
      queryFn:
        fetchProviderRequests,
      retry: false,
    });

/* =========================================================
   CREATE SERVICE REQUEST
   ========================================================= */

export async function createServiceRequest(
  input: ExtendedServiceRequestInput,
): Promise<ServiceRequest> {
  try {
    /* -------------------------------------------------------
       1. CHECK LOGIN
       ------------------------------------------------------- */

    const user =
      await getAuthenticatedUser();

    if (!user) {
      throw new Error(
        "You must be logged in to send a service request.",
      );
    }

    /* -------------------------------------------------------
       2. BASIC ADDRESS VALIDATION
       ------------------------------------------------------- */

    if (!input.address?.trim()) {
      throw new Error(
        "Please provide the service address.",
      );
    }

    /* -------------------------------------------------------
       3. CUSTOMER NAME + PHONE
       ------------------------------------------------------- */

    const customerName =
      input.customerName?.trim() ||
      null;

    const customerPhone =
      input.customerPhone?.trim() ||
      null;

    if (!customerName) {
      throw new Error(
        "Please enter your name.",
      );
    }

    if (!customerPhone) {
      throw new Error(
        "Please enter your mobile number.",
      );
    }

    /* -------------------------------------------------------
       4. DATE + TIME VALIDATION
       ------------------------------------------------------- */

    if (
      input.preferredDate &&
      input.preferredTime &&
      !isFutureDateTime(
        input.preferredDate,
        input.preferredTime,
      )
    ) {
      throw new Error(
        "Please select a future service date and time.",
      );
    }

    /* -------------------------------------------------------
       5. BOOKING FOR SOMEONE ELSE VALIDATION
       ------------------------------------------------------- */

    if (
      input.bookingFor ===
      "someone_else"
    ) {
      if (
        !input.otherPersonName?.trim()
      ) {
        throw new Error(
          "Please enter the other person's name.",
        );
      }

      if (
        !input.otherPersonPhone?.trim()
      ) {
        throw new Error(
          "Please enter the other person's mobile number.",
        );
      }

      if (
        !input.otherPersonAddress?.trim()
      ) {
        throw new Error(
          "Please enter the other person's address.",
        );
      }

      if (
        input.latitude === null ||
        input.latitude === undefined ||
        input.longitude === null ||
        input.longitude === undefined
      ) {
        throw new Error(
          "Please select the other person's exact location on Google Maps.",
        );
      }
    }

    /* -------------------------------------------------------
       6. FIND CATEGORY
       ------------------------------------------------------- */

    const {
      data: category,
      error: categoryError,
    } =
      await supabase
        .from(
          "service_categories",
        )
        .select(
          "id, slug, name",
        )
        .eq(
          "slug",
          input.categorySlug,
        )
        .eq(
          "is_active",
          true,
        )
        .maybeSingle();

    if (categoryError) {
      throw new Error(
        `Unable to find service category: ${categoryError.message}`,
      );
    }

    if (!category) {
      throw new Error(
        "Selected service category was not found.",
      );
    }

    /* -------------------------------------------------------
       7. FIND SERVICE PROBLEM
       ------------------------------------------------------- */

    const {
      data: problems,
      error: problemsError,
    } =
      await supabase
        .from(
          "service_problems",
        )
        .select(
          "id, category_id, name",
        )
        .eq(
          "category_id",
          category.id,
        )
        .eq(
          "is_active",
          true,
        );

    if (problemsError) {
      throw new Error(
        `Unable to load service problems: ${problemsError.message}`,
      );
    }

    const problem = (
      problems ?? []
    ).find(
      (row) =>
        slugify(row.name) ===
        input.problemSlug,
    );

    if (!problem) {
      throw new Error(
        "Selected service problem was not found.",
      );
    }

    /* -------------------------------------------------------
       8. FIND + VERIFY PROVIDER
       ------------------------------------------------------- */

    const {
      data: provider,
      error: providerError,
    } =
      await supabase
        .from(
          "service_providers",
        )
        .select(
          `
          id,
          full_name,
          phone,
          profession,
          city,
          area,
          experience_years,
          is_available,
          work_status,
          approximate_charge,
          rating,
          verification_status,
          profile_image_url
          `,
        )
        .eq(
          "id",
          input.providerId,
        )
        .eq(
          "city",
          DEFAULT_CITY,
        )
        .eq(
          "verification_status",
          "verified",
        )
        .eq(
          "is_available",
          true,
        )
        .eq(
          "work_status",
          "available",
        )
        .maybeSingle();

    if (providerError) {
      throw new Error(
        `Unable to verify selected provider: ${providerError.message}`,
      );
    }

    if (!provider) {
      throw new Error(
        "This service provider is no longer available.",
      );
    }

    /* -------------------------------------------------------
       9. COD ONLY
       ------------------------------------------------------- */

    const paymentMethod =
      "COD";

    /* -------------------------------------------------------
       10. GOOGLE MAPS LOCATION
       ------------------------------------------------------- */

    const mapsUrl =
      input.googleMapsUrl ??
      createGoogleMapsUrl(
        input.latitude,
        input.longitude,
      );

    if (
      input.latitude === null ||
      input.latitude === undefined ||
      input.longitude === null ||
      input.longitude === undefined
    ) {
      throw new Error(
        "Please select the service location on Google Maps before sending the request.",
      );
    }

    if (!mapsUrl) {
      throw new Error(
        "Unable to create the Google Maps location link.",
      );
    }

    /* -------------------------------------------------------
       11. REQUEST EXPIRATION
       ------------------------------------------------------- */

    const expiresAt =
      new Date(
        Date.now() +
          10 * 60 * 1000,
      ).toISOString();

    /* -------------------------------------------------------
       12. INSERT REQUEST
       ------------------------------------------------------- */

    const {
      data: request,
      error: insertError,
    } =
      await supabase
        .from(
          "service_requests",
        )
        .insert({
          customer_id:
            user.id,

          provider_id:
            input.providerId,

          category_id:
            category.id,

          problem_id:
            problem.id,

          problem_description:
            input.notes?.trim() ||
            null,

          customer_address:
            input.address.trim(),

          city:
            DEFAULT_CITY,

          /* NEW */
          customer_name:
            customerName,

          /* NEW */
          customer_phone:
            customerPhone,

          payment_method:
            paymentMethod,

          payment_status:
            "pending",

          request_status:
            "pending",

          preferred_date:
            input.preferredDate ||
            null,

          preferred_time:
            input.preferredTime ||
            null,

          latitude:
            input.latitude,

          longitude:
            input.longitude,

          google_maps_url:
            mapsUrl,

          booking_for:
            input.bookingFor ===
            "someone_else"
              ? "someone_else"
              : "self",

          other_person_name:
            input.otherPersonName?.trim() ||
            null,

          other_person_phone:
            input.otherPersonPhone?.trim() ||
            null,

          other_person_address:
            input.otherPersonAddress?.trim() ||
            null,

          other_person_landmark:
            input.otherPersonLandmark?.trim() ||
            null,

          other_person_notes:
            input.otherPersonNotes?.trim() ||
            null,

          expires_at:
            expiresAt,
        })
        .select(
          `
          id,
          created_at,
          request_status,
          payment_method,
          customer_address,
          problem_description,
          category_id,
          problem_id,
          provider_id,
          preferred_date,
          preferred_time,
          latitude,
          longitude,
          google_maps_url,

          customer_name,
          customer_phone,

          booking_for,
          other_person_name,
          other_person_phone,
          other_person_address,
          other_person_landmark,
          other_person_notes,
          decline_reason,
          cancelled_by
          `,
        )
        .single();

    /* -------------------------------------------------------
       13. SHOW THE REAL SUPABASE ERROR
       ------------------------------------------------------- */

    if (insertError) {
      console.error(
        "Supabase service request INSERT failed:",
        {
          message:
            insertError.message,

          code:
            insertError.code,

          details:
            insertError.details,

          hint:
            insertError.hint,
        },
      );

      throw new Error(
        `Unable to create service request. ${insertError.message}`,
      );
    }

    /* -------------------------------------------------------
       14. RETURN CREATED REQUEST
       ------------------------------------------------------- */

    return {
      id:
        request.id,

      createdAt:
        request.created_at,

      status:
        mapRequestStatus(
          request.request_status,
        ),

      paymentMethod:
        mapPaymentMethod(
          request.payment_method,
        ),

      address:
        request.customer_address ??
        "",

      notes:
        request.problem_description ??
        null,

      preferredDate:
        request.preferred_date ??
        null,

      preferredTime:
        request.preferred_time ??
        null,

      latitude:
        request.latitude ??
        null,

      longitude:
        request.longitude ??
        null,

      googleMapsUrl:
        request.google_maps_url ??
        null,

      /* NEW */
      customerName:
        request.customer_name ??
        null,

      /* NEW */
      customerPhone:
        request.customer_phone ??
        null,

      bookingFor:
        request.booking_for ===
        "someone_else"
          ? "other"
          : "self",

      otherPersonName:
        request.other_person_name ??
        null,

      otherPersonPhone:
        request.other_person_phone ??
        null,

      otherPersonAddress:
        request.other_person_address ??
        null,

      otherPersonLandmark:
        request.other_person_landmark ??
        null,

      otherPersonNotes:
        request.other_person_notes ??
        null,

      declineReason:
        request.decline_reason ??
        null,

      cancelledBy:
        request.cancelled_by ??
        null,

      categoryName:
        category.name,

      problemName:
        problem.name,

      providerName:
        provider.full_name,

      approxCharge:
        Number(
          provider.approximate_charge ??
            0,
        ),
    };
  } catch (error) {
    /* -------------------------------------------------------
       15. NEVER HIDE THE REAL ERROR
       ------------------------------------------------------- */

    console.error(
      "Create service request error:",
      error,
    );

    if (
      error instanceof Error
    ) {
      throw error;
    }

    throw new Error(
      describeError(error),
    );
  }
}

/* =========================================================
   CUSTOMER CANCEL REQUEST
   ========================================================= */

export async function cancelCustomerServiceRequest(
  requestId: string,
  reason: string,
): Promise<void> {
  try {
    const user =
      await getAuthenticatedUser();

    if (!user) {
      throw new Error(
        "You must be logged in as a customer.",
      );
    }

    const finalReason =
      reason?.trim();

    if (!finalReason) {
      throw new Error(
        "Please provide a cancellation reason.",
      );
    }

    const {
      data: cancelledRequest,
      error: cancelError,
    } = await supabase
      .from("service_requests")
      .update({
        request_status:
          "cancelled",

        decline_reason:
          finalReason,

        cancelled_by:
          "customer",
      })
      .eq(
        "id",
        requestId,
      )
      .eq(
        "customer_id",
        user.id,
      )
      .eq(
        "request_status",
        "pending",
      )
      .select(
        "id, request_status",
      )
      .maybeSingle();

    if (cancelError) {
      throw new Error(
        `Unable to cancel service request: ${cancelError.message}`,
      );
    }

    if (!cancelledRequest) {
      throw new Error(
        "This service request can no longer be cancelled. The provider may have already accepted it.",
      );
    }

    console.log(
      "Customer cancelled service request:",
      requestId,
    );
  } catch (error) {
    console.error(
      "Customer cancel service request error:",
      error,
    );

    throw new Error(
      describeError(error),
    );
  }
}

/* =========================================================
   PROVIDER REQUEST ACTIONS
   ========================================================= */

export async function acceptServiceRequest(
  requestId: string,
): Promise<void> {
  try {
    const { data, error } = await supabase.rpc(
      "accept_service_request",
      {
        p_request_id: requestId,
      },
    );

    if (error) {
      throw new Error(error.message);
    }

    if (!data || data.success !== true) {
      throw new Error(
        data?.message ||
          "Unable to accept the service request.",
      );
    }
  } catch (error) {
    console.error(
      "Accept service request error:",
      error,
    );

    throw new Error(
      describeError(error),
    );
  }
}

export async function rejectServiceRequest(
  requestId: string,
  reason?: string,
): Promise<void> {
  const providerId =
    await getCurrentProviderId();

  if (!providerId) {
    throw new Error(
      "You must be logged in as a service provider.",
    );
  }

  const finalReason =
    reason?.trim() ||
    "Provider rejected the service request.";

  const {
    data: request,
    error,
  } =
    await supabase
      .from(
        "service_requests",
      )
      .update({
        request_status:
          "rejected",
        decline_reason:
          finalReason,
        cancelled_by:
          "provider",
        rejected_at:
          new Date().toISOString(),
      })
      .eq(
        "id",
        requestId,
      )
      .eq(
        "provider_id",
        providerId,
      )
      .eq(
        "request_status",
        "pending",
      )
      .select("id")
      .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to reject service request: ${error.message}`,
    );
  }

  if (!request) {
    throw new Error(
      "This service request is no longer pending.",
    );
  }
}

export async function cancelServiceRequest(
  requestId: string,
  reason?: string,
): Promise<void> {
  return rejectServiceRequest(
    requestId,
    reason ||
      "Provider cancelled the service request.",
  );
}

export async function completeServiceRequest(
  requestId: string,
): Promise<void> {
  try {
    const { data, error } = await supabase.rpc(
      "complete_service_request",
      {
        p_request_id: requestId,
      },
    );

    if (error) {
      throw new Error(error.message);
    }

    if (!data || data.success !== true) {
      throw new Error(
        data?.message ||
          "Unable to complete the service request.",
      );
    }
  } catch (error) {
    console.error(
      "Complete service request error:",
      error,
    );

    throw new Error(
      describeError(error),
    );
  }
}

/* =========================================================
   PROVIDER VERIFICATION
   ========================================================= */

export type ProviderVerification = {
  id: string;
  authUserId: string | null;
  fullName: string;
  phone: string;
  profession: string;
  area: string | null;
  city: string;
  experienceYears: number | null;
  approximateCharge:
    | number
    | string
    | null;
  isAvailable: boolean | null;
  workStatus: string | null;
  verificationStatus:
    | string
    | null;
  rating:
    | number
    | string
    | null;
  completedJobs: number | null;
  profileImageUrl:
    | string
    | null;
  createdAt: string | null;
};

async function fetchPendingProviders(): Promise<
  ProviderVerification[]
> {
  const {
    data,
    error,
  } = await supabase
    .from(
      "service_providers",
    )
    .select(
      `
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
      work_status,
      verification_status,
      rating,
      completed_jobs,
      profile_image_url,
      created_at
      `,
    )
    .eq(
      "verification_status",
      "pending",
    )
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    throw new Error(
      `Unable to load pending providers: ${error.message}`,
    );
  }

  return (
    data ?? []
  ).map(
    (provider) => ({
      id: provider.id,

      authUserId:
        provider.auth_user_id ??
        null,

      fullName:
        provider.full_name,

      phone:
        provider.phone,

      profession:
        provider.profession,

      area:
        provider.area ??
        null,

      city:
        provider.city,

      experienceYears:
        provider.experience_years ??
        null,

      approximateCharge:
        provider.approximate_charge ??
        null,

      isAvailable:
        provider.is_available ??
        null,

      workStatus:
        provider.work_status ??
        null,

      verificationStatus:
        provider.verification_status ??
        null,

      rating:
        provider.rating ??
        null,

      completedJobs:
        provider.completed_jobs ??
        null,

      profileImageUrl:
        provider.profile_image_url ??
        null,

      createdAt:
        provider.created_at ??
        null,
    }),
  );
}

export const pendingProvidersQuery =
  () =>
    queryOptions({
      queryKey: [
        "service_providers",
        "verification",
        "pending",
      ],
      queryFn:
        fetchPendingProviders,
      retry: false,
    });

export async function verifyServiceProvider(
  providerId: string,
): Promise<void> {
  const {
    error,
  } = await supabase
    .from(
      "service_providers",
    )
    .update({
      verification_status:
        "verified",
      work_status:
        "available",
      is_available:
        true,
    })
    .eq(
      "id",
      providerId,
    )
    .eq(
      "verification_status",
      "pending",
    );

  if (error) {
    throw new Error(
      `Unable to verify service provider: ${error.message}`,
    );
  }
}

export async function rejectServiceProvider(
  providerId: string,
): Promise<void> {
  const {
    error,
  } = await supabase
    .from(
      "service_providers",
    )
    .update({
      verification_status:
        "rejected",
      is_available:
        false,
      work_status:
        "available",
    })
    .eq(
      "id",
      providerId,
    )
    .eq(
      "verification_status",
      "pending",
    );

  if (error) {
    throw new Error(
      `Unable to reject service provider: ${error.message}`,
    );
  }
}

/* =========================================================
   CUSTOMER REVIEWS
   ========================================================= */

export type ServiceReview = {
  id: string;
  requestId: string;
  rating: number;
  reviewText: string | null;
  createdAt: string;
};

async function fetchMyReviews(): Promise<
  ServiceReview[]
> {
  const user =
    await getAuthenticatedUser();

  if (!user) {
    return [];
  }

  const {
    data,
    error,
  } = await supabase
    .from(
      "service_reviews",
    )
    .select(
      `
      id,
      request_id,
      rating,
      review_text,
      created_at
      `,
    )
    .eq(
      "customer_id",
      user.id,
    )
    .order(
      "created_at",
      {
        ascending: false,
      },
    );

  if (error) {
    throw new Error(
      `Unable to load your reviews: ${error.message}`,
    );
  }

  return (
    data ?? []
  ).map(
    (review) => ({
      id: review.id,

      requestId:
        review.request_id,

      rating:
        Number(
          review.rating,
        ),

      reviewText:
        review.review_text ??
        null,

      createdAt:
        review.created_at,
    }),
  );
}

export const myReviewsQuery =
  () =>
    queryOptions({
      queryKey: [
        "service_reviews",
        "mine",
      ],
      queryFn:
        fetchMyReviews,
      retry: false,
    });

export async function createServiceReview(
  requestId: string,
  rating: number,
  reviewText?: string,
): Promise<void> {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      throw new Error(userError.message);
    }

    if (!user) {
      throw new Error(
        "You must be logged in as a customer.",
      );
    }

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      throw new Error(
        "Please select a rating between 1 and 5 stars.",
      );
    }

    const {
      data: request,
      error: requestError,
    } = await supabase
      .from("service_requests")
      .select(
        `
        id,
        provider_id,
        request_status
        `,
      )
      .eq("id", requestId)
      .eq("customer_id", user.id)
      .maybeSingle();

    if (requestError) {
      throw new Error(
        `Unable to verify service request: ${requestError.message}`,
      );
    }

    if (!request) {
      throw new Error(
        "Service request not found.",
      );
    }

    if (request.request_status !== "completed") {
      throw new Error(
        "Only completed services can be reviewed.",
      );
    }

    if (!request.provider_id) {
      throw new Error(
        "This request does not have a service provider.",
      );
    }

    const {
      error: insertError,
    } = await supabase
      .from("service_reviews")
      .insert({
        request_id: request.id,
        customer_id: user.id,
        provider_id: request.provider_id,
        rating,
        review_text:
          reviewText?.trim() || null,
      });

    if (insertError) {
      if (insertError.code === "23505") {
        throw new Error(
          "You have already reviewed this service.",
        );
      }

      throw new Error(
        `Unable to submit your review: ${insertError.message}`,
      );
    }
  } catch (error) {
    console.error(
      "Create service review error:",
      error,
    );

    throw new Error(
      describeError(error),
    );
  }
}
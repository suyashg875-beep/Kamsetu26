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

/**
 * Convert a service/problem name into the slug format used by the UI.
 *
 * Example:
 * "AC Not Cooling" -> "ac-not-cooling"
 */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The UI already expects an accent for each category.
 * The database does not store this value, so we derive it locally.
 */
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

/**
 * Convert a database service category into the shape expected by the UI.
 */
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

/**
 * Convert a database service problem into the shape expected by the UI.
 */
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

/**
 * Convert a database provider into the shape expected by the UI.
 */
function mapProvider(row: {
  id: string;
  full_name: string;
  phone: string;
  profession: string;
  city: string;
  area: string | null;
  experience_years: number | null;
  is_available: boolean | null;
  approximate_charge: number | string | null;
  rating: number | string | null;
  verification_status: string | null;
  profile_image_url: string | null;
}): ServiceProvider {
  return {
    id: row.id,
    name: row.full_name,
    profession: row.profession,
    area: row.area ?? "",
    city: row.city,
    experienceYears: Number(row.experience_years ?? 0),

    availability: row.is_available
      ? "Available now"
      : "Currently unavailable",

    isAvailable: Boolean(row.is_available),

    approxCharge: Number(row.approximate_charge ?? 0),

    rating:
      row.rating === null
        ? null
        : Number(row.rating),

    isVerified: row.verification_status === "verified",

    phone: row.phone ?? null,

    photoUrl: row.profile_image_url ?? null,
  };
}

/**
 * Convert the database request status into the UI request status.
 *
 * Database:
 * pending
 * provider_assigned
 * accepted
 * scheduled
 * in_progress
 * completed
 * cancelled
 *
 * UI:
 * pending
 * accepted
 * in_progress
 * completed
 * cancelled
 */
function mapRequestStatus(value: string): ServiceRequestStatus {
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

    case "pending":
    default:
      return "pending";
  }
}

/**
 * Convert COD / UPI from database format into the UI format.
 */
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

/* =========================================================
   SERVICE CATEGORIES
   ========================================================= */

async function fetchCategories(): Promise<ServiceCategory[]> {
  const { data, error } = await supabase
    .from("service_categories")
    .select("id, name, slug, description")
    .eq("is_active", true)
    .order("id", { ascending: true });

  if (error) {
    throw new Error(
      `Unable to load service categories: ${error.message}`,
    );
  }

  return (data ?? []).map(mapCategory);
}

/* =========================================================
   SERVICE PROBLEMS
   ========================================================= */

async function fetchProblems(
  categorySlug: string,
): Promise<ServiceProblem[]> {
  /*
   * First find the category using its slug.
   */
  const { data: category, error: categoryError } =
    await supabase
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

  /*
   * The actual database uses category_id.
   */
  const { data, error } = await supabase
    .from("service_problems")
    .select("id, category_id, name")
    .eq("category_id", category.id)
    .eq("is_active", true)
    .order("id", { ascending: true });

  if (error) {
    throw new Error(
      `Unable to load service problems: ${error.message}`,
    );
  }

  return (data ?? []).map((row) =>
    mapProblem(row, category.slug),
  );
}

/* =========================================================
   SERVICE PROVIDERS
   ========================================================= */

async function fetchProviders(
  categorySlug: string,
  problemSlug: string,
): Promise<ServiceProvider[]> {
  /*
   * Step 1:
   * Find the category.
   */
  const { data: category, error: categoryError } =
    await supabase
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

  /*
   * Step 2:
   * Get all active problems under this category.
   *
   * The database doesn't have problem_slug.
   * We generate the slug from the problem name.
   */
  const { data: problems, error: problemsError } =
    await supabase
      .from("service_problems")
      .select("id, category_id, name")
      .eq("category_id", category.id)
      .eq("is_active", true);

  if (problemsError) {
    throw new Error(
      `Unable to find problem: ${problemsError.message}`,
    );
  }

  const problem = (problems ?? []).find(
    (row) => slugify(row.name) === problemSlug,
  );

  if (!problem) {
    return [];
  }

  /*
   * Step 3:
   * provider_services connects providers to problems.
   */
  const {
    data: providerServices,
    error: providerServicesError,
  } = await supabase
    .from("provider_services")
    .select("provider_id")
    .eq("problem_id", problem.id);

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

  /*
   * Step 4:
   * Load the actual provider records.
   *
   * Only available + verified providers are shown.
   * The application is currently for Dhule.
   */
  const { data: providers, error: providersError } =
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
        approximate_charge,
        rating,
        verification_status,
        profile_image_url
        `,
      )
      .in("id", providerIds)
      .eq("city", DEFAULT_CITY)
      .eq("is_available", true)
      .eq("verification_status", "verified")
      .order("rating", {
        ascending: false,
        nullsFirst: false,
      });

  if (providersError) {
    throw new Error(
      `Unable to load providers: ${providersError.message}`,
    );
  }

  return (providers ?? []).map(mapProvider);
}

/* =========================================================
   SINGLE PROVIDER
   ========================================================= */

async function fetchProvider(
  providerId: string,
): Promise<ServiceProvider> {
  const { data, error } = await supabase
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
      approximate_charge,
      rating,
      verification_status,
      profile_image_url
      `,
    )
    .eq("id", providerId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to load provider: ${error.message}`,
    );
  }

  if (!data) {
    throw new Error("Service provider not found.");
  }

  return mapProvider(data);
}

/* =========================================================
   MY SERVICE REQUESTS
   ========================================================= */

async function fetchMyRequests(): Promise<ServiceRequest[]> {
  /*
   * Get the currently logged-in Supabase user.
   */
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
    return [];
  }

  /*
   * Load this customer's requests.
   */
  const { data: requests, error } = await supabase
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
      provider_id
      `,
    )
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(
      `Unable to load your requests: ${error.message}`,
    );
  }

  if (!requests || requests.length === 0) {
    return [];
  }

  /*
   * Collect IDs so we can resolve names.
   */
  const categoryIds = [
    ...new Set(
      requests.map((request) => request.category_id),
    ),
  ];

  const problemIds = [
    ...new Set(
      requests.map((request) => request.problem_id),
    ),
  ];

  const providerIds = [
    ...new Set(
      requests
        .map((request) => request.provider_id)
        .filter(Boolean),
    ),
  ];

  /*
   * Load categories.
   */
  const { data: categories, error: categoriesError } =
    await supabase
      .from("service_categories")
      .select("id, name")
      .in("id", categoryIds);

  if (categoriesError) {
    throw new Error(
      `Unable to load request categories: ${categoriesError.message}`,
    );
  }

  /*
   * Load problems.
   */
  const { data: problems, error: problemsError } =
    await supabase
      .from("service_problems")
      .select("id, name")
      .in("id", problemIds);

  if (problemsError) {
    throw new Error(
      `Unable to load request problems: ${problemsError.message}`,
    );
  }

  /*
   * Load providers.
   */
  let providers:
    | {
        id: string;
        full_name: string;
        approximate_charge: number | string | null;
      }[]
    | null = [];

  if (providerIds.length > 0) {
    const { data, error: providersError } =
      await supabase
        .from("service_providers")
        .select(
          "id, full_name, approximate_charge",
        )
        .in("id", providerIds);

    if (providersError) {
      throw new Error(
        `Unable to load request providers: ${providersError.message}`,
      );
    }

    providers = data;
  }

  /*
   * Build lookup maps.
   */
  const categoryMap = new Map(
    (categories ?? []).map((item) => [
      String(item.id),
      item.name,
    ]),
  );

  const problemMap = new Map(
    (problems ?? []).map((item) => [
      String(item.id),
      item.name,
    ]),
  );

  const providerMap = new Map(
    (providers ?? []).map((item) => [
      item.id,
      item,
    ]),
  );

  /*
   * Convert database rows into UI rows.
   */
  return requests.map((request) => {
    const provider = request.provider_id
      ? providerMap.get(request.provider_id)
      : undefined;

    return {
      id: request.id,
      createdAt: request.created_at,
      status: mapRequestStatus(
        request.request_status,
      ),
      paymentMethod: mapPaymentMethod(
        request.payment_method,
      ),
      address: request.customer_address ?? "",
      notes: request.problem_description ?? null,

      categoryName:
        categoryMap.get(
          String(request.category_id),
        ) ?? "Unknown service",

      problemName:
        problemMap.get(
          String(request.problem_id),
        ) ?? "Unknown problem",

      providerName:
        provider?.full_name ?? "Provider not assigned",

      approxCharge:
        provider?.approximate_charge == null
          ? null
          : Number(provider.approximate_charge),
    };
  });
}

/* =========================================================
   REACT QUERY OPTIONS
   ========================================================= */

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["service_categories"],
    queryFn: fetchCategories,
  });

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
  });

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

export const providerQuery = (
  providerId: string,
) =>
  queryOptions({
    queryKey: [
      "service_provider",
      providerId,
    ],
    queryFn: () =>
      fetchProvider(providerId),
    retry: false,
  });

export const myRequestsQuery = () =>
  queryOptions({
    queryKey: [
      "service_requests",
      "mine",
    ],
    queryFn: fetchMyRequests,
    retry: false,
  });

/* =========================================================
   CREATE SERVICE REQUEST
   ========================================================= */

export async function createServiceRequest(
  input: NewServiceRequestInput,
): Promise<ServiceRequest> {
  try {
    /*
     * 1. Get logged-in customer.
     */
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      throw userError;
    }

    if (!user) {
      throw new Error(
        "You must be logged in to send a service request.",
      );
    }

    /*
     * 2. Find category.
     */
    const { data: category, error: categoryError } =
      await supabase
        .from("service_categories")
        .select("id, slug, name")
        .eq("slug", input.categorySlug)
        .eq("is_active", true)
        .maybeSingle();

    if (categoryError) {
      throw categoryError;
    }

    if (!category) {
      throw new Error(
        "Selected service category was not found.",
      );
    }

    /*
     * 3. Find problem.
     */
    const { data: problems, error: problemsError } =
      await supabase
        .from("service_problems")
        .select("id, category_id, name")
        .eq("category_id", category.id)
        .eq("is_active", true);

    if (problemsError) {
      throw problemsError;
    }

    const problem = (problems ?? []).find(
      (row) =>
        slugify(row.name) === input.problemSlug,
    );

    if (!problem) {
      throw new Error(
        "Selected service problem was not found.",
      );
    }

    /*
     * 4. Database currently supports only COD and UPI.
     *
     * The frontend type also contains "card", but your SQL schema
     * explicitly allows only COD and UPI.
     */
    let paymentMethod: "COD" | "UPI";

    if (input.paymentMethod === "upi") {
      paymentMethod = "UPI";
    } else if (input.paymentMethod === "cash") {
      paymentMethod = "COD";
    } else {
      throw new Error(
        "Card payment is not available yet. Please choose COD or UPI.",
      );
    }

    /*
     * 5. Insert the request.
     *
     * notes -> problem_description
     * address -> customer_address
     */
    const { data: request, error: insertError } =
      await supabase
        .from("service_requests")
        .insert({
          customer_id: user.id,
          provider_id: input.providerId,
          category_id: category.id,
          problem_id: problem.id,
          problem_description:
            input.notes?.trim() || null,
          customer_address:
            input.address.trim(),
          city: DEFAULT_CITY,
          payment_method: paymentMethod,
          payment_status: "pending",
          request_status: "pending",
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
          provider_id
          `,
        )
        .single();

    if (insertError) {
      throw insertError;
    }

    /*
     * 6. Get provider information for the returned UI object.
     */
    const provider = await fetchProvider(
      input.providerId,
    );

    return {
      id: request.id,
      createdAt: request.created_at,
      status: mapRequestStatus(
        request.request_status,
      ),
      paymentMethod: mapPaymentMethod(
        request.payment_method,
      ),
      address:
        request.customer_address ?? "",
      notes:
        request.problem_description ?? null,
      categoryName: category.name,
      problemName: problem.name,
      providerName: provider.name,
      approxCharge:
        provider.approxCharge,
    };
  } catch (error) {
    console.error(
      "Create service request error:",
      error,
    );

    throw new Error(
      describeError(error),
    );
  }
}
import { queryOptions } from "@tanstack/react-query";

import {
  SERVICE_CATEGORIES,
  problemsForCategory,
} from "./catalog";
import { IS_BACKEND_CONNECTED, notConnected } from "./backend";
import type {
  NewServiceRequestInput,
  ServiceCategory,
  ServiceProblem,
  ServiceProvider,
  ServiceRequest,
} from "./types";

/*
 * Read paths. Each function documents the Supabase query it will run once the
 * existing database is connected. Until then nothing is faked: provider and
 * request reads fail with a clear message and the UI shows it.
 */

async function fetchCategories(): Promise<ServiceCategory[]> {
  // supabase.from("service_categories").select("*").order("sort_order")
  return SERVICE_CATEGORIES;
}

async function fetchProblems(categorySlug: string): Promise<ServiceProblem[]> {
  // supabase.from("service_problems").select("*").eq("category_slug", categorySlug)
  return problemsForCategory(categorySlug);
}

async function fetchProviders(
  _categorySlug: string,
  _problemSlug: string,
): Promise<ServiceProvider[]> {
  // supabase
  //   .from("service_providers")
  //   .select("*, provider_services!inner(problem_slug)")
  //   .eq("provider_services.problem_slug", problemSlug)
  //   .eq("city", DEFAULT_CITY)
  if (!IS_BACKEND_CONNECTED) notConnected("Service providers");
  return [];
}

async function fetchProvider(_providerId: string): Promise<ServiceProvider> {
  // supabase.from("service_providers").select("*").eq("id", providerId).single()
  if (!IS_BACKEND_CONNECTED) notConnected("This provider's details");
  return notConnected("This provider's details");
}

async function fetchMyRequests(): Promise<ServiceRequest[]> {
  // supabase.from("service_requests").select("...").eq("customer_id", userId)
  //   .order("created_at", { ascending: false })
  if (!IS_BACKEND_CONNECTED) notConnected("Your requests");
  return [];
}

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["service_categories"],
    queryFn: fetchCategories,
  });

export const problemsQuery = (categorySlug: string) =>
  queryOptions({
    queryKey: ["service_problems", categorySlug],
    queryFn: () => fetchProblems(categorySlug),
  });

export const providersQuery = (categorySlug: string, problemSlug: string) =>
  queryOptions({
    queryKey: ["service_providers", categorySlug, problemSlug],
    queryFn: () => fetchProviders(categorySlug, problemSlug),
    retry: false,
  });

export const providerQuery = (providerId: string) =>
  queryOptions({
    queryKey: ["service_provider", providerId],
    queryFn: () => fetchProvider(providerId),
    retry: false,
  });

export const myRequestsQuery = () =>
  queryOptions({
    queryKey: ["service_requests", "mine"],
    queryFn: fetchMyRequests,
    retry: false,
  });

/** Write path: inserts one row into service_requests for the signed-in customer. */
export async function createServiceRequest(
  _input: NewServiceRequestInput,
): Promise<ServiceRequest> {
  // supabase.from("service_requests").insert({ ...input, customer_id: userId }).select().single()
  return notConnected("Sending a request");
}

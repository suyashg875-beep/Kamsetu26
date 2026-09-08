/**
 * Shapes mirror the tables that already exist in the project's Supabase
 * database. Nothing here creates or seeds data — these are read models used by
 * the UI so the queries in `queries.ts` can be pointed at the real tables.
 *
 * profiles, service_categories, service_problems, service_providers,
 * provider_services, service_requests
 */

export type ServiceCategory = {
  /** service_categories.id (uuid) once connected */
  id: string;
  /** service_categories.slug */
  slug: string;
  /** service_categories.name */
  name: string;
  /** short helper line shown under the name */
  tagline: string;
  /** accent used by the UI, derived locally from the slug */
  accent: "terra" | "jewel" | "saffron" | "ink" | "terra-deep";
};

export type ServiceProblem = {
  /** service_problems.id */
  id: string;
  /** service_problems.slug */
  slug: string;
  /** service_problems.category_slug -> service_categories.slug */
  categorySlug: string;
  /** service_problems.name */
  name: string;
};

export type ServiceProvider = {
  /** service_providers.id */
  id: string;
  /** service_providers.full_name */
  name: string;
  /** service_providers.profession */
  profession: string;
  /** service_providers.area */
  area: string;
  /** service_providers.city */
  city: string;
  /** service_providers.experience_years */
  experienceYears: number;
  /** service_providers.availability e.g. "Available now" */
  availability: string;
  /** service_providers.is_available */
  isAvailable: boolean;
  /** service_providers.approx_charge — INR */
  approxCharge: number;
  /** service_providers.rating */
  rating: number | null;
  /** service_providers.is_verified */
  isVerified: boolean;
  /** service_providers.phone */
  phone: string | null;
  /** service_providers.photo_url */
  photoUrl: string | null;
};

export type PaymentMethod = "cash" | "upi" | "card";

export type ServiceRequestStatus =
  | "pending"
  | "accepted"
  | "in_progress"
  | "completed"
  | "cancelled";

export type ServiceRequest = {
  /** service_requests.id */
  id: string;
  /** service_requests.created_at */
  createdAt: string;
  /** service_requests.status */
  status: ServiceRequestStatus;
  /** service_requests.payment_method */
  paymentMethod: PaymentMethod;
  /** service_requests.address */
  address: string;
  /** service_requests.notes */
  notes: string | null;
  categoryName: string;
  problemName: string;
  providerName: string;
  approxCharge: number | null;
};

export type CustomerProfile = {
  /** profiles.id === auth.users.id */
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
};

export type SignUpInput = {
  fullName: string;
  mobile: string;
  email: string;
  /** Passed to Supabase Auth only. Never written to the profiles table. */
  password: string;
  address: string;
  city: string;
  pincode: string;
};

export type NewServiceRequestInput = {
  providerId: string;
  categorySlug: string;
  problemSlug: string;
  address: string;
  paymentMethod: PaymentMethod;
  notes?: string;
};
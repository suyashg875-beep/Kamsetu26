/**
 * KamSetu application data types.
 *
 * These types match the data used by the Supabase database
 * and the React/TanStack Query frontend.
 */

export type ServiceCategory = {
  /** service_categories.id */
  id: string;

  /** service_categories.slug */
  slug: string;

  /** service_categories.name */
  name: string;

  /** Short helper line shown under the name */
  tagline: string;

  /** Accent used by the UI */
  accent:
    | "terra"
    | "jewel"
    | "saffron"
    | "ink"
    | "terra-deep";
};

export type ServiceProblem = {
  /** service_problems.id */
  id: string;

  /** Slug generated from problem name */
  slug: string;

  /** Parent category slug */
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

  /** Human-readable availability text */
  availability: string;

  /** service_providers.is_available */
  isAvailable: boolean;

  /** Current work status */
  workStatus: "available" | "busy";

  /** service_providers.approximate_charge */
  approxCharge: number;

  /** service_providers.rating */
  rating: number | null;

  /** service_providers.verification_status */
  isVerified: boolean;

  /** service_providers.phone */
  phone: string | null;

  /** service_providers.profile_image_url */
  photoUrl: string | null;
};

export type PaymentMethod =
  | "cash"
  | "upi"
  | "card";

export type ServiceRequestStatus =
  | "pending"
  | "accepted"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "rejected"
  | "expired";

export type ServiceRequest = {
  /** service_requests.id */
  id: string;

  /** service_requests.created_at */
  createdAt: string;

  /** Current request status */
  status: ServiceRequestStatus;

  /** Payment method */
  paymentMethod: PaymentMethod;

  /** Service address */
  address: string;

  /** Customer notes */
  notes: string | null;

  /** Requested service date */
  preferredDate: string | null;

  /** Requested service time */
  preferredTime: string | null;

  /** Latitude of service location */
  latitude: number | null;

  /** Longitude of service location */
  longitude: number | null;

  /** Google Maps URL */
  googleMapsUrl: string | null;

  /** Customer name */
  customerName: string | null;

  /** Customer phone */
  customerPhone: string | null;

  /** Person receiving the service */
  bookingFor: "self" | "other";

  /** Other person's name */
  otherPersonName: string | null;

  /** Other person's phone */
  otherPersonPhone: string | null;

  /** Other person's address */
  otherPersonAddress: string | null;

  /** Other person's landmark */
  otherPersonLandmark: string | null;

  /** Other person's notes */
  otherPersonNotes: string | null;

  /** Cancellation/rejection reason */
  declineReason: string | null;

  /** Who cancelled/rejected the request */
  cancelledBy:
    | "customer"
    | "provider"
    | "system"
    | null;

  /** Category name */
  categoryName: string;

  /** Problem name */
  problemName: string;

  /** Provider name */
  providerName: string;

  /** Provider charge */
  approxCharge: number | null;
};

export type CustomerProfile = {
  /** profiles.id === auth.users.id */
  id: string;

  /** Customer full name */
  fullName: string;

  /** Customer mobile */
  mobile: string;

  /** Customer email */
  email: string;

  /** Saved address */
  address: string;

  /** City */
  city: string;

  /** Pincode */
  pincode: string;
};

export type SignUpInput = {
  /** Customer/provider full name */
  fullName: string;

  /** Mobile number */
  mobile: string;

  /** Email */
  email: string;

  /** Passed only to Supabase Auth */
  password: string;

  /** Address */
  address: string;

  /** City */
  city: string;

  /** Pincode */
  pincode: string;
};

export type NewServiceRequestInput = {
  /** Selected service provider */
  providerId: string;

  /** Service category slug */
  categorySlug: string;

  /** Problem slug */
  problemSlug: string;

  /** Service address */
  address: string;

  /** Selected payment method */
  paymentMethod: PaymentMethod;

  /** Optional customer notes */
  notes?: string;

  /** Preferred service date */
  preferredDate: string;

  /** Preferred service time */
  preferredTime: string;
};
/**
 * Single place where KamSetu talks to its backend.
 *
 * The project's Supabase database (profiles, service_categories,
 * service_problems, service_providers, provider_services, service_requests)
 * is NOT connected to this app yet, so every data call below fails loudly with
 * a friendly message instead of returning invented records.
 *
 * When the connection is added:
 *   1. flip IS_BACKEND_CONNECTED to true
 *   2. replace each `notConnected()` call with the query written above it
 */

export const IS_BACKEND_CONNECTED = false;

export const NOT_CONNECTED_MESSAGE =
  "Not connected to the KamSetu database yet, so live information can't be loaded.";

export class BackendNotConnectedError extends Error {
  constructor(what = "This information") {
    super(`${what} will appear here once the KamSetu database is connected.`);
    this.name = "BackendNotConnectedError";
  }
}

export function notConnected(what?: string): never {
  throw new BackendNotConnectedError(what);
}

export function isNotConnected(error: unknown): boolean {
  return error instanceof BackendNotConnectedError;
}

export function describeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

import type { Place } from "./nearby";

const SHOPPER_ROLES = new Set(["CUSTOMER", "RESTAURANT_OWNER", "MOTORIZADO"]);

/**
 * Decides whether the entry location screen should appear instead of the unfiltered catalog.
 * - Shown for guests and shoppers (customer, owner, driver) who have not chosen a delivery place yet.
 * - Never shown once a place exists (account default or device place), nor for staff/admin roles.
 */
export function needsLocationGate({ place, role }: { place: Place | null; role?: string | null }): boolean {
  if (place) return false;
  if (role && !SHOPPER_ROLES.has(role)) return false;
  return true;
}

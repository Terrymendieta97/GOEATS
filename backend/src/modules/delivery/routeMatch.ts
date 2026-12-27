import { getShippingDistanceKm } from "../../utils/shipping";

export const SAME_SECTOR_DROPOFF_KM = 1.5;
export const NEARBY_PICKUP_KM = 1.0;
export const SAME_RESTAURANT_UNPICKED_DROPOFF_KM = 2.5;
export const VERY_CLOSE_DROPOFF_KM = 0.8;
export const VERY_CLOSE_DROPOFF_MAX_PICKUP_KM = 1.5;

export interface RouteOrderCoords {
  id: number;
  restaurantId: number;
  pickedUpAt?: Date | string | null;
  deliveryLat: number | null;
  deliveryLng: number | null;
  restaurant: {
    id?: number;
    name?: string;
    mapLatitude: number | null;
    mapLongitude: number | null;
  };
}

export interface RouteMatchResult {
  matched: boolean;
  score: number; // Higher = better match
  badge: string; // Ultra-short 3-second label for driver on motorcycle
  detail: string;
  sameRestaurant: boolean;
  pickupGapKm: number | null;
  dropoffGapKm: number | null;
  matchedActiveOrderId: number | null;
}

export function formatShortDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return "";
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `${meters} m`;
  }
  return `${km.toFixed(1)} km`;
}

/**
 * Evaluates whether a ready candidate order fits smoothly along the driver's
 * active deliveries without causing long detours or cold food.
 */
export function evaluateRouteMatch(
  candidate: RouteOrderCoords,
  activeOrders: RouteOrderCoords[]
): RouteMatchResult {
  let best: RouteMatchResult = {
    matched: false,
    score: 0,
    badge: "",
    detail: "",
    sameRestaurant: false,
    pickupGapKm: null,
    dropoffGapKm: null,
    matchedActiveOrderId: null,
  };

  for (const active of activeOrders) {
    if (active.id === candidate.id) continue;

    const sameRestaurant = candidate.restaurantId === active.restaurantId;
    const pickupGapKm = sameRestaurant
      ? 0
      : getShippingDistanceKm(
          active.restaurant.mapLatitude,
          active.restaurant.mapLongitude,
          candidate.restaurant.mapLatitude,
          candidate.restaurant.mapLongitude
        );
    const dropoffGapKm = getShippingDistanceKm(
      active.deliveryLat,
      active.deliveryLng,
      candidate.deliveryLat,
      candidate.deliveryLng
    );

    const notPickedUpYet = !active.pickedUpAt;
    let matched = false;
    let score = 0;
    let badge = "";
    let detail = "";

    // 1. Same restaurant + dropoff in same sector (best possible match)
    if (sameRestaurant && dropoffGapKm !== null && dropoffGapKm <= SAME_SECTOR_DROPOFF_KM) {
      matched = true;
      score = 100 - dropoffGapKm * 10;
      badge = `Mismo local · Entrega a ${formatShortDistance(dropoffGapKm)}`;
      detail = "Retiras en el mismo local y entregas muy cerca de tu destino.";
    }
    // 2. Nearby restaurant (<= 1 km) + dropoff in same sector (<= 1.5 km)
    else if (
      pickupGapKm !== null &&
      dropoffGapKm !== null &&
      pickupGapKm <= NEARBY_PICKUP_KM &&
      dropoffGapKm <= SAME_SECTOR_DROPOFF_KM
    ) {
      matched = true;
      score = 80 - (pickupGapKm + dropoffGapKm) * 8;
      badge = `Local a ${formatShortDistance(pickupGapKm)} · Entrega a ${formatShortDistance(dropoffGapKm)}`;
      detail = "Local muy cercano y cliente en el mismo sector.";
    }
    // 3. Same restaurant while driver hasn't picked up the active order yet (up to 2.5 km dropoff)
    else if (sameRestaurant && notPickedUpYet && (dropoffGapKm === null || dropoffGapKm <= SAME_RESTAURANT_UNPICKED_DROPOFF_KM)) {
      matched = true;
      score = 70 - (dropoffGapKm ?? 1.5) * 6;
      badge = "Mismo local · Retiras juntos";
      detail = dropoffGapKm !== null
        ? `Mismo restaurante y entrega a ${formatShortDistance(dropoffGapKm)} de tu destino.`
        : "Puedes retirar ambos pedidos en la misma parada.";
    }
    // 4. Very close dropoff (<= 0.8 km) with nearby pickup (<= 1.5 km)
    else if (
      dropoffGapKm !== null &&
      dropoffGapKm <= VERY_CLOSE_DROPOFF_KM &&
      pickupGapKm !== null &&
      pickupGapKm <= VERY_CLOSE_DROPOFF_MAX_PICKUP_KM
    ) {
      matched = true;
      score = 60 - (pickupGapKm + dropoffGapKm) * 8;
      badge = `Entrega a ${formatShortDistance(dropoffGapKm)} de tu destino`;
      detail = `Local a ${formatShortDistance(pickupGapKm)} y entrega en la misma zona.`;
    }

    if (matched && score > best.score) {
      best = {
        matched: true,
        score: Math.round(score * 10) / 10,
        badge,
        detail,
        sameRestaurant,
        pickupGapKm: pickupGapKm !== null ? Math.round(pickupGapKm * 100) / 100 : null,
        dropoffGapKm: dropoffGapKm !== null ? Math.round(dropoffGapKm * 100) / 100 : null,
        matchedActiveOrderId: active.id,
      };
    }
  }

  return best;
}

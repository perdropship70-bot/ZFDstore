import type { DeliveryZone } from '@/types/marketplace';

/** Haversine distance in kilometers between two lat/lon coordinates */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface DeliveryEstimate {
  zone: DeliveryZone | null;
  distanceKm: number;
  fee: number;
  isFree: boolean;
  estimatedHours: number;
}

export function calculateDeliveryFee(params: {
  subtotal: number;
  region: string;
  lat?: number;
  lon?: number;
  zones: DeliveryZone[];
  fallbackFee: number;
  fallbackFreeThreshold: number;
}): DeliveryEstimate {
  const { subtotal, region, lat, lon, zones, fallbackFee, fallbackFreeThreshold } = params;
  const active = zones.filter((z) => z.isActive);
  const matched =
    active.find((z) => z.region.toLowerCase() === region.split(',')[0].trim().toLowerCase()) ||
    active[0] ||
    null;

  if (!matched) {
    const isFree = subtotal === 0 || subtotal >= fallbackFreeThreshold;
    return {
      zone: null,
      distanceKm: 0,
      fee: isFree ? 0 : fallbackFee,
      isFree,
      estimatedHours: 24,
    };
  }

  const distanceKm =
    lat !== undefined && lon !== undefined
      ? Math.round(haversineKm(matched.centerLat, matched.centerLon, lat, lon) * 10) / 10
      : 5;

  if (subtotal === 0 || subtotal >= matched.freeThreshold) {
    return { zone: matched, distanceKm, fee: 0, isFree: true, estimatedHours: matched.estimatedHours };
  }

  const rawFee = matched.baseFee + Math.round(distanceKm * matched.perKmFee);
  // Round cleanly to nearest 1 000 UZS
  const roundedFee = Math.round(rawFee / 1000) * 1000;
  return {
    zone: matched,
    distanceKm,
    fee: roundedFee,
    isFree: false,
    estimatedHours: matched.estimatedHours,
  };
}

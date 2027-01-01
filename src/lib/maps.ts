import { haversineKm } from '@/lib/delivery';

export const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
export const isGoogleMapsConfigured = Boolean(googleMapsApiKey && googleMapsApiKey.length > 10);

export interface RouteEstimate {
  distanceKm: number;
  estimatedMinutes: number;
  estimatedLabel: string;
}

/**
 * Estimates road distance (1.28x Haversine heuristic) and truck delivery ETA.
 * Replace with Google Maps Distance Matrix API when VITE_GOOGLE_MAPS_API_KEY is live.
 */
export function estimateDeliveryRoute(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): RouteEstimate {
  const straightKm = haversineKm(fromLat, fromLon, toLat, toLon);
  const roadKm = Math.max(0.5, Math.round(straightKm * 1.28 * 10) / 10);
  const avgSpeedKmh = roadKm <= 25 ? 32 : 62;
  const minutes = Math.max(20, Math.round((roadKm / avgSpeedKmh) * 60));
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return {
    distanceKm: roadKm,
    estimatedMinutes: minutes,
    estimatedLabel: hours > 0 ? `${hours}h ${mins}m` : `${mins} min`,
  };
}

/** Requests live GPS coordinates from courier or customer browser with permission */
export function requestBrowserGps(): Promise<{ lat: number; lon: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported in this browser'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });
}

export function buildGoogleMapsDirectionsUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lon.toFixed(6)}`;
}

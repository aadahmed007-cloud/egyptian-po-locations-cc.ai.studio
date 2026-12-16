// Utilities for extracting coordinates from Google Maps URLs and Egyptian geolocations

export interface LatLngResult {
  lat: number;
  lng: number;
  isExact: boolean;
}

export const EGYPT_GOVERNORATE_CENTROIDS: Record<string, { lat: number; lng: number }> = {
  'القاهرة': { lat: 30.0444, lng: 31.2357 },
  'الجيزة': { lat: 30.0131, lng: 31.2089 },
  'الإسكندرية': { lat: 31.2001, lng: 29.9187 },
  'القليوبية': { lat: 30.4660, lng: 31.1853 },
  'الشرقية': { lat: 30.5877, lng: 31.5020 },
  'الدقهلية': { lat: 31.0409, lng: 31.3785 },
  'الغربية': { lat: 30.7865, lng: 31.0004 },
  'المنوفية': { lat: 30.5526, lng: 31.0094 },
  'البحيرة': { lat: 31.0379, lng: 30.4725 },
  'كفر الشيخ': { lat: 31.1107, lng: 30.9388 },
  'دمياط': { lat: 31.4175, lng: 31.8144 },
  'بورسعيد': { lat: 31.2653, lng: 32.3019 },
  'الإسماعيلية': { lat: 30.6043, lng: 32.2723 },
  'السويس': { lat: 29.9668, lng: 32.5498 },
  'شمال سيناء': { lat: 31.1316, lng: 33.7984 },
  'جنوب سيناء': { lat: 28.2415, lng: 33.6223 },
  'بني سويف': { lat: 29.0661, lng: 31.0994 },
  'الفيوم': { lat: 29.3084, lng: 30.8428 },
  'المنيا': { lat: 28.1099, lng: 30.7503 },
  'أسيوط': { lat: 27.1801, lng: 31.1837 },
  'سوهاج': { lat: 26.5569, lng: 31.6948 },
  'قنا': { lat: 26.1642, lng: 32.7267 },
  'الأقصر': { lat: 25.6989, lng: 32.6421 },
  'أسوان': { lat: 24.0889, lng: 32.8998 },
  'البحر الأحمر': { lat: 27.2579, lng: 33.8116 },
  'الوادي الجديد': { lat: 25.4514, lng: 30.5472 },
  'مطروح': { lat: 31.3543, lng: 27.2373 },
};

export function isValidEgyptCoord(lat: number, lng: number): boolean {
  // Egypt bounding box approx: Lat 21.0 - 32.5, Lng 24.0 - 37.5
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= 21.0 && lat <= 32.5 && lng >= 24.0 && lng <= 37.5;
}

/**
 * Parses coordinates from Google Maps URLs or raw "lat, lng" strings.
 * Prioritizes exact pin markers (!3d...!4d..., q=, query=, ll=, center=, place/)
 * before viewport camera (@lat,lng), then falls back to governorate centroid.
 */
export function extractCoordinatesFromGoogleMapsUrl(
  url?: string | null,
  governorate?: string,
  officeCode?: string
): LatLngResult {
  if (url && typeof url === 'string') {
    const trimmed = url.trim();

    // 1. Try Google Maps data pin (!3dLAT!4dLNG) - exact place marker inside /place/.../data=... URLs
    const dataPinMatch = trimmed.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
    if (dataPinMatch && dataPinMatch[1] && dataPinMatch[2]) {
      const lat = parseFloat(dataPinMatch[1]);
      const lng = parseFloat(dataPinMatch[2]);
      if (isValidEgyptCoord(lat, lng)) {
        return { lat, lng, isExact: true };
      }
    }

    // 2. Try q=, query=, ll=, center= query parameters
    const qMatch = trimmed.match(/[?&](?:q|query|ll|center)=(-?\d{1,2}\.\d+)(?:,|%2C|\+|%20|,\s*)(-?\d{1,3}\.\d+)/i);
    if (qMatch && qMatch[1] && qMatch[2]) {
      const lat = parseFloat(qMatch[1]);
      const lng = parseFloat(qMatch[2]);
      if (isValidEgyptCoord(lat, lng)) {
        return { lat, lng, isExact: true };
      }
    }

    // 3. Try place/lat,lng
    const placeMatch = trimmed.match(/place\/(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
    if (placeMatch && placeMatch[1] && placeMatch[2]) {
      const lat = parseFloat(placeMatch[1]);
      const lng = parseFloat(placeMatch[2]);
      if (isValidEgyptCoord(lat, lng)) {
        return { lat, lng, isExact: true };
      }
    }

    // 4. Try @lat,lng (viewport center)
    const atMatch = trimmed.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
    if (atMatch && atMatch[1] && atMatch[2]) {
      const lat = parseFloat(atMatch[1]);
      const lng = parseFloat(atMatch[2]);
      if (isValidEgyptCoord(lat, lng)) {
        return { lat, lng, isExact: true };
      }
    }

    // 5. Try generic lat, lng format inside URL or direct "lat, lng" input
    const genericMatch = trimmed.match(/(-?\d{1,2}\.\d{3,})[,\s]+(-?\d{1,3}\.\d{3,})/);
    if (genericMatch && genericMatch[1] && genericMatch[2]) {
      const lat = parseFloat(genericMatch[1]);
      const lng = parseFloat(genericMatch[2]);
      if (isValidEgyptCoord(lat, lng)) {
        return { lat, lng, isExact: true };
      }
    }
  }

  // Fallback to governorate centroid
  const base = (governorate && EGYPT_GOVERNORATE_CENTROIDS[governorate]) || { lat: 30.0444, lng: 31.2357 };

  // Small deterministic dispersion so stacked fallback pins remain clickable without drifting far
  let offsetLat = 0;
  let offsetLng = 0;
  if (officeCode) {
    let hash = 0;
    for (let i = 0; i < officeCode.length; i++) {
      hash = (hash << 5) - hash + officeCode.charCodeAt(i);
      hash |= 0;
    }
    const angle = (Math.abs(hash) % 360) * (Math.PI / 180);
    const radius = 0.002 + ((Math.abs(hash) % 10) * 0.0004); // ~200m to 600m dispersion
    offsetLat = Math.cos(angle) * radius;
    offsetLng = Math.sin(angle) * radius;
  }

  return {
    lat: Number((base.lat + offsetLat).toFixed(6)),
    lng: Number((base.lng + offsetLng).toFixed(6)),
    isExact: false,
  };
}

/**
 * Builds a Google Maps Search URL by official office name & governorate
 * so users can directly open the real post office listing on Google Maps.
 */
export function buildGoogleMapsSearchUrl(
  officeName?: string,
  governorate?: string,
  address?: string
): string {
  const parts = [officeName, governorate, address ? '' : 'مصر'].filter(Boolean);
  const query = parts.join(' ').trim() || 'البريد المصري مصر';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

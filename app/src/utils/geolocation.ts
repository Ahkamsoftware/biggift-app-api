/**
 * "Use my current location" for address forms.
 *
 * 1. Asks the browser for the device position (the user sees a permission prompt).
 * 2. Turns the coordinates into an address with OpenStreetMap Nominatim
 *    (free, no API key; fine for occasional, user-triggered lookups).
 *
 * For heavy production traffic, swap reverseGeocode() for a paid geocoder
 * (e.g. Google Maps); callers only depend on DetectedAddress.
 */

export interface DetectedAddress {
  /** House/building, street and area, ready for the "Address" field. */
  line1: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  lat: number;
  lon: number;
}

export class LocationError extends Error {}

const getPosition = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new LocationError("Your browser doesn't support location. Please enter the address manually."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, (err) => {
      const messages: Record<number, string> = {
        1: 'Location permission was denied. Allow location for this site, or enter the address manually.',
        2: "We couldn't find your location. Please try again or enter the address manually.",
        3: 'Finding your location took too long. Please try again.',
      };
      reject(new LocationError(messages[err.code] || 'Could not get your location.'));
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });

const pick = (obj: Record<string, string | undefined>, keys: string[]) =>
  keys.map((k) => obj[k]).find((v) => !!v) || '';

export async function reverseGeocode(lat: number, lon: number): Promise<DetectedAddress> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lon}`;
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  if (!res.ok) throw new LocationError('Could not look up the address for your location. Please enter it manually.');
  const data = await res.json();
  const a: Record<string, string | undefined> = data.address || {};

  const line1 = [
    pick(a, ['house_number', 'building']),
    pick(a, ['road', 'pedestrian', 'street']),
    pick(a, ['neighbourhood', 'suburb', 'quarter', 'residential']),
  ]
    .filter(Boolean)
    .join(', ');

  return {
    line1: line1 || (data.display_name || '').split(',').slice(0, 3).join(',').trim(),
    city: pick(a, ['city', 'town', 'village', 'municipality', 'city_district', 'county', 'state_district']),
    state: pick(a, ['state']),
    pincode: (pick(a, ['postcode']) || '').replace(/\s/g, ''),
    country: pick(a, ['country']),
    lat,
    lon,
  };
}

/** Current device location → address. Throws LocationError with a user-friendly message. */
export async function detectCurrentAddress(): Promise<DetectedAddress> {
  const pos = await getPosition();
  return reverseGeocode(pos.coords.latitude, pos.coords.longitude);
}

/** Small embeddable OpenStreetMap view with a marker (for previews). */
export const osmEmbedUrl = (lat: number, lon: number, delta = 0.004) =>
  `https://www.openstreetmap.org/export/embed.html?bbox=${lon - delta},${lat - delta},${lon + delta},${lat + delta}&layer=mapnik&marker=${lat},${lon}`;

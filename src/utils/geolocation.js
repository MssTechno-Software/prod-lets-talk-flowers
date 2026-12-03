// Browser GPS location -> a delivery address the shopper can review and edit.
//
// GPS only gives coordinates; turning them into a street address uses OpenStreetMap's public
// Nominatim reverse-geocoding service (no key needed, called only when the shopper asks).
// Whether the address can be delivered to is still decided by BigCommerce, not here.

const GEO_ERRORS = {
  1: 'Location permission was denied. You can allow it in your browser settings, or enter your address below.',
  2: 'We couldn’t determine your location. Please enter your address below.',
  3: 'Finding your location took too long. Please try again or enter your address below.',
};

/** Asks the browser for the current position. Resolves { latitude, longitude }. */
export function getCurrentPosition({ timeout = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Your browser doesn’t support location detection. Please enter your address below.'));
      return;
    }
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      reject(new Error('Location detection needs a secure (https) connection. Please enter your address below.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      (err) => reject(new Error(GEO_ERRORS[err.code] ?? GEO_ERRORS[2])),
      { enableHighAccuracy: true, timeout, maximumAge: 5 * 60 * 1000 },
    );
  });
}

/** Coordinates -> { address1, city, stateOrProvinceCode, stateOrProvince, postalCode, countryCode }. */
export async function reverseGeocode({ latitude, longitude }) {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.search = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    lat: String(latitude),
    lon: String(longitude),
  }).toString();

  let json;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json', 'Accept-Language': 'en' } });
    if (!res.ok) throw new Error();
    json = await res.json();
  } catch {
    throw new Error('We found your location but couldn’t look up the address. Please enter it below.');
  }
  const a = json?.address;
  if (!a) throw new Error('We couldn’t find an address at your location. Please enter it below.');

  // e.g. "CA-ON" -> "ON"
  const isoRegion = a['ISO3166-2-lvl4'] ?? a['ISO3166-2-lvl3'] ?? '';
  return {
    address1: [a.house_number, a.road].filter(Boolean).join(' '),
    city: a.city ?? a.town ?? a.village ?? a.municipality ?? a.suburb ?? '',
    stateOrProvinceCode: isoRegion.includes('-') ? isoRegion.split('-')[1] : '',
    stateOrProvince: a.state ?? '',
    postalCode: a.postcode ?? '',
    countryCode: (a.country_code ?? '').toUpperCase(),
  };
}

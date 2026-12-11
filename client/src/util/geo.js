// Straight-line distance between two {lat, lng} points, in km (haversine formula)
export const distanceKm = (a, b) => {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// Rough ETA assuming an average city speed of 25 km/h
export const etaMinutes = (km, speedKmh = 25) => Math.max(1, Math.round((km / speedKmh) * 60));

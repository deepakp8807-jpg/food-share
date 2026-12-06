export function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const nums = [lat1, lng1, lat2, lng2].map(Number);
  if (nums.some((n) => Number.isNaN(n) || !Number.isFinite(n))) {
    return null;
  }

  const [aLat, aLng, bLat, bLng] = nums;
  const earthRadiusKm = 6371;
  const dLat = toRadians(bLat - aLat);
  const dLng = toRadians(bLng - aLng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(aLat)) *
      Math.cos(toRadians(bLat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((earthRadiusKm * c).toFixed(2));
}

export function parseCoordinates(lat, lng) {
  if (
    lat === undefined ||
    lng === undefined ||
    lat === null ||
    lng === null ||
    lat === '' ||
    lng === ''
  ) {
    return { latitude: null, longitude: null };
  }

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);

  if (
    Number.isNaN(parsedLat) ||
    Number.isNaN(parsedLng) ||
    parsedLat < -90 ||
    parsedLat > 90 ||
    parsedLng < -180 ||
    parsedLng > 180
  ) {
    return null;
  }

  return { latitude: parsedLat, longitude: parsedLng };
}

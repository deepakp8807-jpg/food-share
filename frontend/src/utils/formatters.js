import { CATEGORY_IMAGES } from '../data/mockData';

export function formatDateTime(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(value) {
  if (!value) return 'Just now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} min${diffMinutes > 1 ? 's' : ''} ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

export function getExpiryCountdown(expiryDate) {
  if (!expiryDate) {
    return { label: 'N/A', isExpired: false, isUrgent: false, isWarning: false };
  }
  const target = new Date(expiryDate).getTime();
  if (Number.isNaN(target)) {
    return { label: String(expiryDate), isExpired: false, isUrgent: false, isWarning: false };
  }

  const diffMs = target - Date.now();
  if (diffMs <= 0) {
    return { label: 'Expired', isExpired: true, isUrgent: true, isWarning: false };
  }

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  let label = '';
  if (days > 0) {
    label = `${days}d ${hours}h left`;
  } else if (hours > 0) {
    label = `${hours}h ${minutes}m left`;
  } else {
    label = `${Math.max(1, minutes)}m left`;
  }

  return {
    label,
    isExpired: false,
    isUrgent: diffMs <= 2 * 60 * 60 * 1000,
    isWarning: diffMs <= 6 * 60 * 60 * 1000,
  };
}

export function toDateInputValue(value) {
  if (!value) return new Date().toISOString().split('T')[0];
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return new Date().toISOString().split('T')[0];
  return date.toISOString().split('T')[0];
}

export function toDateTimeLocalValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function normalizeFood(rawFood) {
  if (!rawFood) return null;
  const fallbackImage =
    CATEGORY_IMAGES[rawFood.category] || CATEGORY_IMAGES['Cooked Meals'];
  const imageUrl =
    typeof rawFood.image === 'string'
      ? rawFood.image
      : rawFood.image?.url || fallbackImage;

  const donorObj =
    rawFood.donor && typeof rawFood.donor === 'object' ? rawFood.donor : null;

  return {
    ...rawFood,
    id: rawFood._id || rawFood.id,
    image: imageUrl,
    rawQuantity: rawFood.quantity,
    quantity:
      rawFood.unit !== undefined
        ? `${rawFood.quantity} ${rawFood.unit}`
        : String(rawFood.quantity ?? ''),
    location: rawFood.pickupLocation || rawFood.location || '',
    pickupAddress: rawFood.pickupLocation || rawFood.pickupAddress || '',
    preparedDateFormatted: formatDate(rawFood.preparedDate),
    expiryTime: formatDateTime(rawFood.expiryDate),
    postedAgo: formatRelativeTime(rawFood.createdAt),
    distanceKm:
      rawFood.distanceKm !== undefined && rawFood.distanceKm !== null
        ? rawFood.distanceKm
        : null,
    coordinates: rawFood.coordinates || { latitude: null, longitude: null },
    storageCondition: rawFood.storageCondition || 'Room Temperature',
    packagingType: rawFood.packagingType || 'Sealed Food-Grade Container',
    allergens: rawFood.allergens || 'None declared',
    safetyNotes: rawFood.safetyNotes || '',
    donorId: donorObj?._id || (typeof rawFood.donor === 'string' ? rawFood.donor : ''),
    donorName: donorObj?.name || rawFood.donorName || 'Community Donor',
    donorOrganization:
      donorObj?.organization || rawFood.donorOrganization || 'Independent Donor',
    donorPhone: donorObj?.phone || rawFood.donorPhone || 'Not provided',
    donorEmail: donorObj?.email || rawFood.donorEmail || 'Not provided',
  };
}

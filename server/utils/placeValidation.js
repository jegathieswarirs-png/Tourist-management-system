import { isHttpUrl } from './httpUrl.js';

const fieldRules = {
  name: { required: true, maxLength: 100 },
  city: { required: true, maxLength: 100 },
  country: { required: true, maxLength: 100 },
  description: { required: true, maxLength: 2000 },
  imageUrl: { required: false, maxLength: 2048 },
  bestTimeToVisit: { required: false, maxLength: 100 }
};

export function validatePlaceInput(input, { partial = false } = {}) {
  const errors = [];
  const values = {};
  const coordinateFields = new Set(['latitude', 'longitude']);

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['Request body must be an object.'], values };
  }

  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(fieldRules, key) && !coordinateFields.has(key)) {
      errors.push(`Unexpected field: ${key}.`);
    }
  }

  for (const [field, rule] of Object.entries(fieldRules)) {
    const provided = Object.hasOwn(input, field);
    if (!provided && (rule.required && !partial)) {
      errors.push(`${field} is required.`);
      continue;
    }
    if (!provided) continue;

    if (typeof input[field] !== 'string') {
      errors.push(`${field} must be a string.`);
      continue;
    }

    const value = input[field].trim();
    if (rule.required && value.length === 0) {
      errors.push(`${field} cannot be empty.`);
    } else if (value.length > rule.maxLength) {
      errors.push(`${field} must be ${rule.maxLength} characters or fewer.`);
    } else {
      values[field] = value;
    }
  }

  const hasLatitude = Object.hasOwn(input, 'latitude');
  const hasLongitude = Object.hasOwn(input, 'longitude');
  if (hasLatitude !== hasLongitude) {
    errors.push('Provide both latitude and longitude together.');
  } else if (hasLatitude) {
    const latitude = input.latitude;
    const longitude = input.longitude;
    if (latitude === null && longitude === null) {
      values.latitude = null;
      values.longitude = null;
    } else if (
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      errors.push('Latitude must be between -90 and 90 and longitude between -180 and 180.');
    } else {
      values.latitude = latitude;
      values.longitude = longitude;
    }
  }

  if (Object.hasOwn(values, 'imageUrl') && values.imageUrl) {
    if (!isHttpUrl(values.imageUrl)) {
      errors.push('imageUrl must be a valid HTTP or HTTPS URL.');
    }
  }

  if (partial && Object.keys(values).length === 0 && errors.length === 0) {
    errors.push('Provide at least one field to update.');
  }

  return { errors, values };
}

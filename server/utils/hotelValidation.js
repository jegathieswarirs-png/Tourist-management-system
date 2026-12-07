import mongoose from 'mongoose';
import { isHttpUrl } from './httpUrl.js';

const stringRules = {
  name: { required: true, maxLength: 120 },
  address: { required: true, maxLength: 300 },
  currency: { required: false, maxLength: 3 },
  contactPhone: { required: false, maxLength: 40 },
  website: { required: false, maxLength: 2048 },
  imageUrl: { required: false, maxLength: 2048 }
};

const numberRules = {
  starRating: { required: true, minimum: 1, maximum: 5, integer: true },
  pricePerNight: { required: true, minimum: 0, maximum: 100000000 }
};

export function validateHotelInput(input, { partial = false } = {}) {
  const errors = [];
  const values = {};
  const knownFields = new Set([
    ...Object.keys(stringRules),
    ...Object.keys(numberRules),
    'destination',
    'amenities'
  ]);

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['Request body must be an object.'], values };
  }

  for (const key of Object.keys(input)) {
    if (!knownFields.has(key)) errors.push(`Unexpected field: ${key}.`);
  }

  for (const [field, rule] of Object.entries(stringRules)) {
    const provided = Object.hasOwn(input, field);
    if (!provided && rule.required && !partial) {
      errors.push(`${field} is required.`);
      continue;
    }
    if (!provided) continue;

    if (typeof input[field] !== 'string') {
      errors.push(`${field} must be a string.`);
      continue;
    }

    const value = input[field].trim();
    if (rule.required && !value) {
      errors.push(`${field} cannot be empty.`);
    } else if (value.length > rule.maxLength) {
      errors.push(`${field} must be ${rule.maxLength} characters or fewer.`);
    } else if (field === 'currency' && !/^[A-Za-z]{3}$/.test(value)) {
      errors.push('currency must be a three-letter currency code.');
    } else {
      values[field] = field === 'currency' ? value.toUpperCase() : value;
    }
  }

  for (const [field, rule] of Object.entries(numberRules)) {
    const provided = Object.hasOwn(input, field);
    if (!provided && rule.required && !partial) {
      errors.push(`${field} is required.`);
      continue;
    }
    if (!provided) continue;

    const value = input[field];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      errors.push(`${field} must be a number.`);
    } else if (value < rule.minimum || value > rule.maximum) {
      errors.push(`${field} must be between ${rule.minimum} and ${rule.maximum}.`);
    } else if (rule.integer && !Number.isInteger(value)) {
      errors.push(`${field} must be a whole number.`);
    } else {
      values[field] = value;
    }
  }

  if (Object.hasOwn(input, 'destination') || (!partial && !Object.hasOwn(input, 'destination'))) {
    if (typeof input.destination !== 'string' || !mongoose.isValidObjectId(input.destination)) {
      if (!partial || Object.hasOwn(input, 'destination')) {
        errors.push('Select a valid tourist place.');
      }
    } else {
      values.destination = input.destination;
    }
  }

  if (Object.hasOwn(input, 'amenities')) {
    if (
      !Array.isArray(input.amenities) ||
      input.amenities.length > 20 ||
      input.amenities.some(
        (amenity) =>
          typeof amenity !== 'string' ||
          amenity.trim().length === 0 ||
          amenity.trim().length > 60
      )
    ) {
      errors.push('Provide up to 20 non-empty amenities, each 60 characters or fewer.');
    } else {
      values.amenities = input.amenities.map((amenity) => amenity.trim());
    }
  }

  for (const field of ['website', 'imageUrl']) {
    if (Object.hasOwn(values, field) && values[field] && !isHttpUrl(values[field])) {
      errors.push(`${field} must be a valid HTTP or HTTPS URL.`);
    }
  }

  if (partial && Object.keys(values).length === 0 && errors.length === 0) {
    errors.push('Provide at least one field to update.');
  }

  return { errors, values };
}

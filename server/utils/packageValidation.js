import mongoose from 'mongoose';
import { isHttpUrl } from './httpUrl.js';

const stringRules = {
  title: { required: true, maxLength: 120 },
  description: { required: true, maxLength: 2000 },
  currency: { required: false, maxLength: 3 },
  imageUrl: { required: false, maxLength: 2048 }
};

const numberRules = {
  durationDays: { required: true, minimum: 1, maximum: 365, integer: true },
  price: { required: true, minimum: 0, maximum: 1000000000 },
  maxGroupSize: { required: false, minimum: 1, maximum: 1000, integer: true }
};

export function validatePackageInput(input, { partial = false } = {}) {
  const errors = [];
  const values = {};

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['Request body must be an object.'], values };
  }

  const knownFields = new Set([
    ...Object.keys(stringRules),
    ...Object.keys(numberRules),
    'destinations'
  ]);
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

  if (Object.hasOwn(input, 'destinations') || (!partial && !Object.hasOwn(input, 'destinations'))) {
    const destinations = input.destinations;
    if (!Array.isArray(destinations) || destinations.length === 0) {
      if (!partial || Object.hasOwn(input, 'destinations')) {
        errors.push('Select at least one tourist place.');
      }
    } else if (
      destinations.some(
        (id) => typeof id !== 'string' || !mongoose.isValidObjectId(id)
      )
    ) {
      errors.push('Every destination must be a valid tourist place ID.');
    } else if (new Set(destinations).size !== destinations.length) {
      errors.push('A destination can only be selected once.');
    } else {
      values.destinations = destinations;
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

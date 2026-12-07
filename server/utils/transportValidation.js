import mongoose from 'mongoose';
import { isHttpUrl } from './httpUrl.js';

const modes = new Set(['bus', 'train', 'flight', 'ferry', 'metro', 'taxi', 'other']);
const stringRules = {
  provider: { required: true, maxLength: 120 },
  origin: { required: true, maxLength: 120 },
  currency: { required: false, maxLength: 3 },
  estimatedDuration: { required: false, maxLength: 100 },
  schedule: { required: false, maxLength: 500 },
  bookingUrl: { required: false, maxLength: 2048 },
  contactPhone: { required: false, maxLength: 40 },
  notes: { required: false, maxLength: 1000 }
};

export function validateTransportInput(input, { partial = false } = {}) {
  const errors = [];
  const values = {};
  const knownFields = new Set([...Object.keys(stringRules), 'mode', 'destination', 'estimatedPrice']);

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['Request body must be an object.'], values };
  }

  for (const key of Object.keys(input)) {
    if (!knownFields.has(key)) errors.push(`Unexpected field: ${key}.`);
  }

  if (Object.hasOwn(input, 'mode') || (!partial && !Object.hasOwn(input, 'mode'))) {
    if (typeof input.mode !== 'string' || !modes.has(input.mode)) {
      errors.push('Select a valid transport mode.');
    } else {
      values.mode = input.mode;
    }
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

  if (
    Object.hasOwn(input, 'destination') ||
    (!partial && !Object.hasOwn(input, 'destination'))
  ) {
    if (typeof input.destination !== 'string' || !mongoose.isValidObjectId(input.destination)) {
      errors.push('Select a valid tourist place.');
    } else {
      values.destination = input.destination;
    }
  }

  if (Object.hasOwn(input, 'estimatedPrice')) {
    if (input.estimatedPrice === null) {
      values.estimatedPrice = null;
    } else if (
      typeof input.estimatedPrice !== 'number' ||
      !Number.isFinite(input.estimatedPrice) ||
      input.estimatedPrice < 0 ||
      input.estimatedPrice > 100000000
    ) {
      errors.push('estimatedPrice must be a number between 0 and 100000000.');
    } else {
      values.estimatedPrice = input.estimatedPrice;
    }
  }

  if (Object.hasOwn(values, 'bookingUrl') && values.bookingUrl) {
    if (!isHttpUrl(values.bookingUrl)) {
      errors.push('bookingUrl must be a valid HTTP or HTTPS URL.');
    }
  }

  if (partial && Object.keys(values).length === 0 && errors.length === 0) {
    errors.push('Provide at least one field to update.');
  }

  return { errors, values };
}

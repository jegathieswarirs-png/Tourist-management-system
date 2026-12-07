import mongoose from 'mongoose';

export function validateBookingInput(input) {
  const errors = [];
  const values = {};
  const allowedFields = new Set([
    'tourPackageId',
    'startDate',
    'travelers',
    'specialRequests'
  ]);

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['Request body must be an object.'], values };
  }

  for (const key of Object.keys(input)) {
    if (!allowedFields.has(key)) errors.push(`Unexpected field: ${key}.`);
  }

  if (typeof input.tourPackageId !== 'string' || !mongoose.isValidObjectId(input.tourPackageId)) {
    errors.push('Select a valid tour package.');
  } else {
    values.tourPackageId = input.tourPackageId;
  }

  if (
    typeof input.startDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) ||
    Number.isNaN(Date.parse(`${input.startDate}T00:00:00.000Z`)) ||
    new Date(`${input.startDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== input.startDate
  ) {
    errors.push('Choose a valid start date.');
  } else if (input.startDate < new Date().toISOString().slice(0, 10)) {
    errors.push('The trip start date cannot be in the past.');
  } else {
    values.startDate = new Date(`${input.startDate}T00:00:00.000Z`);
  }

  if (!Number.isInteger(input.travelers) || input.travelers < 1 || input.travelers > 1000) {
    errors.push('Travelers must be a whole number between 1 and 1000.');
  } else {
    values.travelers = input.travelers;
  }

  if (input.specialRequests === undefined) {
    values.specialRequests = '';
  } else if (
    typeof input.specialRequests !== 'string' ||
    input.specialRequests.trim().length > 500
  ) {
    errors.push('Special requests must be 500 characters or fewer.');
  } else {
    values.specialRequests = input.specialRequests.trim();
  }

  return { errors, values };
}

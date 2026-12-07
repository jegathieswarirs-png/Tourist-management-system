const allowedFields = new Set(['name', 'relationship', 'phone', 'email', 'notes']);
const phonePattern = /^\+?[0-9][0-9\s().-]{5,24}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmergencyContactInput(input, { partial = false } = {}) {
  const errors = [];
  const values = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['Request body must be an object.'], values };
  }

  for (const key of Object.keys(input)) {
    if (!allowedFields.has(key)) errors.push(`Unexpected field: ${key}.`);
  }

  for (const field of ['name', 'relationship']) {
    if (Object.hasOwn(input, field) || !partial) {
      const value = typeof input[field] === 'string' ? input[field].trim() : '';
      const maxLength = field === 'name' ? 100 : 60;
      if (!value || value.length > maxLength) {
        errors.push(`${field === 'name' ? 'Contact name' : 'Relationship'} is required and must be ${maxLength} characters or fewer.`);
      } else {
        values[field] = value;
      }
    }
  }

  if (Object.hasOwn(input, 'phone') || !partial) {
    const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
    if (!phonePattern.test(phone)) {
      errors.push('Enter a valid phone number, including country code if needed.');
    } else {
      values.phone = phone;
    }
  }

  if (Object.hasOwn(input, 'email') || !partial) {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    if (email && (email.length > 254 || !emailPattern.test(email))) {
      errors.push('Enter a valid email address or leave this field empty.');
    } else {
      values.email = email;
    }
  }

  if (Object.hasOwn(input, 'notes')) {
    if (typeof input.notes !== 'string' || input.notes.trim().length > 500) {
      errors.push('Notes must be 500 characters or fewer.');
    } else {
      values.notes = input.notes.trim();
    }
  }

  if (partial && Object.keys(values).length === 0 && errors.length === 0) {
    errors.push('Provide at least one field to update.');
  }

  return { errors, values };
}

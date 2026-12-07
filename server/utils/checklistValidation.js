const categories = new Set(['packing', 'documents', 'health', 'money', 'other']);

export function validateChecklistInput(input, { partial = false } = {}) {
  const errors = [];
  const values = {};
  const allowedFields = new Set(['title', 'category', 'notes', 'completed']);

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['Request body must be an object.'], values };
  }

  for (const key of Object.keys(input)) {
    if (!allowedFields.has(key)) errors.push(`Unexpected field: ${key}.`);
  }

  if (Object.hasOwn(input, 'title') || !partial) {
    if (typeof input.title !== 'string' || !input.title.trim()) {
      errors.push('Item title is required.');
    } else if (input.title.trim().length > 150) {
      errors.push('Item title must be 150 characters or fewer.');
    } else {
      values.title = input.title.trim();
    }
  }

  if (Object.hasOwn(input, 'category')) {
    if (typeof input.category !== 'string' || !categories.has(input.category)) {
      errors.push('Choose a valid checklist category.');
    } else {
      values.category = input.category;
    }
  }

  if (Object.hasOwn(input, 'notes')) {
    if (typeof input.notes !== 'string' || input.notes.trim().length > 500) {
      errors.push('Notes must be 500 characters or fewer.');
    } else {
      values.notes = input.notes.trim();
    }
  }

  if (Object.hasOwn(input, 'completed')) {
    if (typeof input.completed !== 'boolean') {
      errors.push('completed must be true or false.');
    } else {
      values.completed = input.completed;
    }
  }

  if (partial && Object.keys(values).length === 0 && errors.length === 0) {
    errors.push('Provide at least one field to update.');
  }

  return { errors, values };
}

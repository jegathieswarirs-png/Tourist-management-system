const allowedFields = new Set(['rating', 'comment']);

export function validateReviewInput(input, { partial = false } = {}) {
  const errors = [];
  const values = {};
  const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {};

  if (Object.keys(body).some((key) => !allowedFields.has(key))) {
    errors.push('Only rating and comment may be provided.');
  }

  if (!partial || Object.hasOwn(body, 'rating')) {
    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      errors.push('Rating must be a whole number from 1 to 5.');
    } else {
      values.rating = rating;
    }
  }

  if (!partial || Object.hasOwn(body, 'comment')) {
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    if (comment.length < 10 || comment.length > 1000) {
      errors.push('Review comment must be between 10 and 1000 characters.');
    } else {
      values.comment = comment;
    }
  }

  if (partial && Object.keys(body).length === 0) {
    errors.push('Provide a rating or comment to update.');
  }

  return { errors, values };
}

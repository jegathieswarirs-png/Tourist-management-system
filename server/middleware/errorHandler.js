export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;

  if (error.code === 11000) {
    return response.status(409).json({ message: 'A record with that value already exists.' });
  }

  if (error.name === 'ValidationError' || error.type === 'entity.parse.failed') {
    return response.status(400).json({ message: 'The request data is invalid.' });
  }
  if (error.name === 'CastError') {
    return response.status(400).json({ message: 'The request contains an invalid identifier.' });
  }

  console.error(error);
  return response.status(500).json({ message: 'An unexpected server error occurred.' });
}

import jwt from 'jsonwebtoken';

export function requireRole(requiredRole) {
  return function checkRole(request, response, next) {
    const authorization = request.get('authorization');
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice('Bearer '.length)
      : null;

    if (!token) {
      return response.status(401).json({ message: 'Sign-in is required.' });
    }

    if (!process.env.JWT_SECRET) {
      return response.status(500).json({ message: 'Authentication is not configured.' });
    }

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (typeof payload === 'string' || typeof payload.sub !== 'string') {
        return response.status(401).json({ message: 'The session is invalid.' });
      }
      if (payload.role !== requiredRole) {
        return response.status(403).json({ message: 'You do not have permission.' });
      }

      request.auth = {
        id: payload.sub,
        email: typeof payload.email === 'string' ? payload.email : '',
        role: requiredRole
      };
      return next();
    } catch {
      return response.status(401).json({ message: 'The session is invalid or expired.' });
    }
  };
}

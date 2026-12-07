export async function getApiHealth(signal) {
  const response = await fetch('/api/health', { signal });

  if (!response.ok) {
    throw new Error(`The API returned an error (${response.status}).`);
  }

  return response.json();
}

export async function apiRequest(
  path,
  { method = 'GET', token, body, signal } = {}
) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(path, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal
  });
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : {};

  if (!response.ok) {
    throw new Error(payload.message || `The request failed (${response.status}).`);
  }

  return payload;
}

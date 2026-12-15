import { ApiError } from './apiError';

export { ApiError };

const DEMO_PREFIX = '/api/demo/';

export async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  // Intercepteur de la démo : tout /api/demo/* est traité dans le navigateur, rien ne part au serveur.
  if (url.startsWith(DEMO_PREFIX)) {
    const { handleDemoRequest } = await import('../demo/backend');
    return (await handleDemoRequest(method, url, body)) as T;
  }
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? 'ERROR', data?.message ?? 'Erreur réseau', data?.details);
  }
  return data as T;
}

export const api = {
  get: <T>(url: string) => request<T>('GET', url),
  post: <T>(url: string, body: unknown = {}) => request<T>('POST', url, body),
  patch: <T>(url: string, body: unknown) => request<T>('PATCH', url, body),
  put: <T>(url: string, body: unknown) => request<T>('PUT', url, body),
  del: <T>(url: string) => request<T>('DELETE', url),
};

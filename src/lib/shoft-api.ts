/** Client HTTP commun pour les écrans SHOFT.
 * En production, définir EXPO_PUBLIC_API_URL dans l'environnement de build.
 */
export const SHOFT_API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  process.env.EXPO_PUBLIC_SHOFT_API_URL ||
  'http://127.0.0.1:4000'
).replace(/\/$/, '');

export type ShoftApiError = { error?: string; code?: string };

export async function shoftApi<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${SHOFT_API_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((payload as ShoftApiError).error || `Erreur API (${response.status})`);
  return payload as T;
}

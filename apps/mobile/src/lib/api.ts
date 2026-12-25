// Calls our Vercel API with the user's Firebase ID token. Throws with the server's message.
import { auth } from './firebase';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? '';

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  if (!BASE) throw new Error('EXPO_PUBLIC_API_URL is not set');
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Network error. Check your internet connection.');
  }
  const json = await res.json().catch(() => null);
  if (!json?.ok) throw new Error(json?.error ?? `Server error (${res.status})`);
  return json.data as T;
}

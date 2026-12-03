// ─────────────────────────────────────────────────────────
// src/api.ts — appels HTTP vers le backend (JWT en Bearer)
// ─────────────────────────────────────────────────────────
const BASE_URL = `${import.meta.env.VITE_API_URL ?? ''}/api`;

function headers(): HeadersInit {
  const token = localStorage.getItem('token');
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

async function handle(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Token expiré : on repasse en invité
    if (res.status === 401 && typeof data?.error === 'string' && data.error.includes('Token') && localStorage.getItem('token')) {
      localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.reload();
    }
    throw new Error(data.error || 'Erreur serveur');
  }
  return data;
}

const get  = (p: string, auth = false) => fetch(`${BASE_URL}${p}`, auth ? { headers: headers() } : undefined).then(handle);
const send = (method: string, p: string, body?: unknown) =>
  fetch(`${BASE_URL}${p}`, { method, headers: headers(), body: body === undefined ? undefined : JSON.stringify(body) }).then(handle);

// ── Auth ─────────────────────────────────────────────────
export async function register(body: {
  phone: string; password: string; role: 'customer' | 'business'; name?: string;
  business_name?: string; business_type?: string; city?: string; address?: string;
  lat?: number; lng?: number; open_from?: string; open_to?: string; description?: string;
}) {
  const data = await send('POST', '/auth/register', body);
  localStorage.setItem('token', data.token); localStorage.setItem('user', JSON.stringify(data.user));
  return data;
}
export async function login(phone: string, password: string) {
  const data = await send('POST', '/auth/login', { phone, password });
  localStorage.setItem('token', data.token); localStorage.setItem('user', JSON.stringify(data.user));
  return data;
}
export function logout() { localStorage.removeItem('token'); localStorage.removeItem('user'); }
export function getCurrentUser() {
  const raw = localStorage.getItem('user');
  return raw ? JSON.parse(raw) : null;
}

// ── Offres ───────────────────────────────────────────────
export const getOffers = (f?: { city?: string; category?: string; item_type?: string }) =>
  get(`/offers?${new URLSearchParams(Object.entries(f ?? {}).filter(([, v]) => v) as [string, string][])}`);
export const getBusinessOffers = (businessId: string | number) => get(`/offers/business/${businessId}`);
export const getMyOffers = () => get('/offers/business/mine', true);
export const createOffer = (body: Record<string, unknown>) => send('POST', '/offers', body);
export const updateOffer = (id: string | number, body: Record<string, unknown>) => send('PUT', `/offers/${id}`, body);
export const deleteOffer = (id: string | number) => send('DELETE', `/offers/${id}`);

export const getOfferReviews = (id: string | number) => get(`/offers/${id}/reviews`);
export const postOfferReview = (id: string | number, b: { rating: number; comment?: string }) => send('POST', `/offers/${id}/reviews`, b);
export const updateOfferReview = (id: string | number, b: { rating: number; comment?: string }) => send('PUT', `/offers/${id}/reviews`, b);
export const deleteOfferReview = (id: string | number) => send('DELETE', `/offers/${id}/reviews`);

// ── Commerces ────────────────────────────────────────────
export const getPartners = (f?: { city?: string; type?: string }) =>
  get(`/business/partners?${new URLSearchParams(Object.entries(f ?? {}).filter(([, v]) => v) as [string, string][])}`);
export const getBusiness = (id: string | number) => get(`/business/${id}`);
export const getBusinessReviews = (id: string | number) => get(`/business/${id}/reviews`);
export const postBusinessReview = (id: string | number, b: { rating: number; comment?: string }) => send('POST', `/business/${id}/reviews`, b);
export const getBusinessDashboard = () => get('/business/dashboard', true);

// ── Réservations ─────────────────────────────────────────
export const requestSmsCode = () => send('POST', '/reservations/request-sms', {});
export const createReservation = (body: {
  offer_id: number; quantity: number; sms_code: string;
  selected_variant?: Record<string, string>; buyer_name?: string;
}) => send('POST', '/reservations', body);
export const getMyReservations = () => get('/reservations/mine', true);
export const getBusinessReservations = () => get('/reservations/business', true);
export const updateReservationStatus = (id: number, status: 'completed' | 'cancelled') =>
  send('PATCH', `/reservations/${id}/status`, { status });

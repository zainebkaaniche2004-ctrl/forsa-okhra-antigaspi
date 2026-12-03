const FALLBACK_BUSINESS = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80';
const FALLBACK_OFFER    = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80';
const API_BASE          = (import.meta.env.VITE_API_URL as string) || '';

function resolveUrl(url: string): string {
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  if (url.startsWith('/api/')) return `${API_BASE}${url}`;
  return url;
}

export function getBusinessImage(url?: string | null, _type?: string): string {
  if (!url) return FALLBACK_BUSINESS;
  const resolved = resolveUrl(url);
  return resolved || FALLBACK_BUSINESS;
}

export function getOfferImage(url?: string | null, _category?: string): string {
  if (!url) return FALLBACK_OFFER;
  const resolved = resolveUrl(url);
  return resolved || FALLBACK_OFFER;
}

export function getProductImage(url?: string | null): string {
  if (!url) return FALLBACK_OFFER;
  const resolved = resolveUrl(url);
  return resolved || FALLBACK_OFFER;
}
import { Category, ItemType, Offer } from '../data/mockData';

/** Ligne SQL renvoyée par /api/offers → objet Offer utilisé par l'interface. */
export function adaptOffer(o: any): Offer {
  let variants = o.variants;
  if (typeof variants === 'string') { try { variants = JSON.parse(variants); } catch { variants = null; } }
  return {
    id:              String(o.id),
    businessId:      o.business_id,
    restaurantName:  o.restaurantName ?? o.business_name ?? '',
    title:           o.title,
    description:     o.description ?? '',
    category:        o.category as Category,
    itemType:        o.item_type as ItemType,
    originalPrice:   parseFloat(o.original_price),
    discountedPrice: parseFloat(o.discounted_price),
    currency:        'TND',
    distance:        '',
    address:         o.address ?? '',
    pickupTime:      o.pickup_time ?? '',
    rating:          parseFloat(o.rating) || 0,
    reviewsCount:    0,
    imageUrl:        o.image_url ?? '',
    soldOut:         Boolean(o.sold_out),
    itemsLeft:       o.items_left,
    city:            o.city ?? '',
    coordinates:     (o.lat && o.lng) ? [parseFloat(o.lat), parseFloat(o.lng)] : [0, 0],
    createdAt:       o.created_at ?? null,
    expiresAt:       o.expires_at ?? null,
    variants:        variants ?? null,
  };
}

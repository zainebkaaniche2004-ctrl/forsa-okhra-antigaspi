export type Category = 'All' | 'Restaurant' | 'Boulangerie' | 'Pâtisserie' | 'Café' | 'Fast-food' | 'Traiteur' | 'Supermarché' | 'Épicerie' | 'Fruits & Légumes' | 'Boucherie' | 'Poissonnerie' | 'Hotel' | 'Poulet & Rôtisserie' | 'Autre';
export type ItemType = 'Specific Product' | 'Surprise Box';

export interface Offer {
  id: string;
  businessId?: string | number;   // ← ID du commerçant (pour page publique)
  restaurantName: string;
  title: string;
  description: string;
  category: Category;
  itemType: ItemType;
  originalPrice: number;
  discountedPrice: number;
  currency: string;
  distance: string;
  address: string;
  pickupTime: string;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  soldOut: boolean;
  itemsLeft: number;
  coordinates: [number, number];
  reservationCode?: string;
  city: string;
  createdAt?: string | null;
  expiresAt?: string | null;
  variants?: { type: string; values: { label: string; price?: number }[] }[] | null;
}
import { Offer } from '../data/mockData';
import { MapPin, Clock, Star, ShoppingBag, Package, Gift } from 'lucide-react';

function cleanAddress(address: string): string {
  if (!address) return '';
  if (/^-?\d+\.?\d*\s*,\s*-?\d+\.?\d*$/.test(address.trim())) return '';
  const parts = address.split(',');
  if (/^[2-9A-Z]{2,8}\+[2-9A-Z]{2,3}/i.test(parts[0].trim())) {
    return parts.slice(1).join(',').trim();
  }
  return address;
}

interface OfferCardProps {
  offer: Offer;
  onClick: () => void;
  onBusinessClick?: (businessId: string | number) => void;
}

export default function OfferCard({ offer, onClick, onBusinessClick }: OfferCardProps) {
  return (
    <div
      onClick={() => !offer.soldOut && onClick()}
      className={`bg-jasmin rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-300 border border-medina/5 group flex flex-col h-full relative ${
        offer.soldOut ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
      }`}
    >
      {/* Image Container */}
      <div className="relative h-48 overflow-hidden">
        <img
          src={offer.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'}
          alt={offer.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-medina/80 to-transparent" />

        {/* Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {offer.soldOut ? (
            <span className="bg-medina/90 text-jasmin text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              Épuisé
            </span>
          ) : (
            <span className="bg-tunis-red text-jasmin text-xs font-bold px-3 py-1 rounded-full shadow-md">
              {offer.itemsLeft ?? '?'} restants
            </span>
          )}
          <span className="bg-jasmin/90 text-medina text-xs font-bold px-3 py-1 rounded-full shadow-md flex items-center w-fit">
            {offer.itemType === 'Surprise Box'
              ? <><Gift className="w-3 h-3 mr-1" /> Boîte Surprise</>
              : <><Package className="w-3 h-3 mr-1" /> Produit Spécifique</>}
          </span>
        </div>

        {/* Restaurant Name & Rating */}
        <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
          {/* Clic sur le nom → page publique commerçant */}
          <button
            onClick={e => {
              e.stopPropagation();
              if (onBusinessClick && offer.businessId) {
                onBusinessClick(offer.businessId);
              }
            }}
            className={`font-display font-bold text-xl text-jasmin drop-shadow-md truncate pr-2 text-left ${
              onBusinessClick ? 'hover:underline' : ''
            }`}
          >
            {offer.restaurantName}
          </button>
          <div className="flex items-center bg-jasmin/20 backdrop-blur-sm rounded-full px-2 py-1 shrink-0">
            <Star className="w-3 h-3 text-saffron fill-saffron mr-1" />
            <span className="text-jasmin text-xs font-medium">{offer.rating}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col">
        <h4 className="font-display font-semibold text-lg text-medina mb-1">{offer.title}</h4>
        <p className="text-medina/60 text-sm line-clamp-2 mb-4 flex-1">{offer.description}</p>

        {/* Meta info */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center text-medina/70 text-sm">
            <MapPin className="w-4 h-4 mr-2 text-olive flex-shrink-0" />
            {cleanAddress(offer.address) ? (
              <span className="truncate" title={offer.address}>{cleanAddress(offer.address)}</span>
            ) : (
              <span className="truncate text-medina/40">{offer.city}</span>
            )}
          </div>
          <div className="flex items-center text-medina/70 text-sm">
            <Clock className="w-4 h-4 mr-2 text-saffron flex-shrink-0" />
            <span className="truncate">{offer.pickupTime}</span>
          </div>
        </div>

        {/* Price & Action */}
        <div className="flex items-center justify-between pt-4 border-t border-medina/10 mt-auto">
          <div>
            {offer.itemType !== 'Surprise Box' && (
              <span className="text-medina/40 line-through text-sm mr-2 font-medium">
                {offer.originalPrice.toFixed(2)} {offer.currency}
              </span>
            )}
            <span className="text-tunis-red font-display font-bold text-xl">
              {offer.discountedPrice.toFixed(2)} {offer.currency}
            </span>
          </div>
          <button
            disabled={offer.soldOut}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              offer.soldOut
                ? 'bg-medina/10 text-medina/40 cursor-not-allowed'
                : 'bg-olive hover:bg-olive/90 text-jasmin shadow-md'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

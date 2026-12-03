import { useEffect, useState } from 'react';
import { ArrowLeft, MapPin, Star, Clock } from 'lucide-react';
import { getBusiness, getBusinessOffers, getBusinessReviews } from '../api';
import { getBusinessImage } from '../utils/images';
import { adaptOffer } from '../utils/offers';
import { Offer } from '../data/mockData';
import OfferCard from './OfferCard';

interface Props { businessId: string | number; onBack: () => void; onOfferClick: (o: Offer) => void; }

export default function BusinessPublicPage({ businessId, onBack, onOfferClick }: Props) {
  const [biz, setBiz] = useState<any>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    getBusiness(businessId).then(setBiz).catch(() => {});
    getBusinessOffers(businessId).then(d => setOffers(d.map(adaptOffer))).catch(() => {});
    getBusinessReviews(businessId).then(setReviews).catch(() => {});
  }, [businessId]);

  if (!biz) return <p className="p-8 text-medina/60">Chargement…</p>;
  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-medina/70"><ArrowLeft className="w-4 h-4" /> Retour</button>
      <div className="bg-jasmin rounded-3xl overflow-hidden border border-medina/5 shadow-sm">
        <img src={getBusinessImage(biz.cover_url || biz.logo_url, biz.type)} alt="" className="h-48 w-full object-cover" />
        <div className="p-6 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-medina">{biz.name}</h1>
            <span className="flex items-center gap-1 font-bold"><Star className="w-5 h-5 fill-saffron text-saffron" />{Number(biz.rating || 0).toFixed(1)}</span>
          </div>
          <p className="text-sm text-medina/70">{biz.type}</p>
          <p className="text-sm text-medina/70 flex items-center gap-1.5"><MapPin className="w-4 h-4" />{biz.address}, {biz.city}</p>
          {biz.open_from && <p className="text-sm text-medina/70 flex items-center gap-1.5"><Clock className="w-4 h-4" />{biz.open_from} – {biz.open_to}</p>}
          {biz.description && <p className="text-medina/80 pt-2">{biz.description}</p>}
        </div>
      </div>

      <h2 className="text-xl font-bold text-medina">Offres du moment</h2>
      {offers.length === 0 && <p className="text-medina/60">Aucune offre active.</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {offers.map(o => <OfferCard key={o.id} offer={o} onClick={() => onOfferClick(o)} />)}
      </div>

      {reviews.length > 0 && (
        <>
          <h2 className="text-xl font-bold text-medina">Avis clients</h2>
          <div className="space-y-3">
            {reviews.map(r => (
              <div key={r.id} className="bg-jasmin rounded-2xl p-4 border border-medina/5">
                <div className="flex items-center justify-between text-sm">
                  <b>{r.reviewer_phone}</b>
                  <span className="flex gap-0.5">{Array.from({ length: Math.round(r.rating) }).map((_, i) => <Star key={i} className="w-4 h-4 fill-saffron text-saffron" />)}</span>
                </div>
                {r.comment && <p className="text-sm text-medina/80 mt-1">{r.comment}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

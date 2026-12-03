import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, MapPin, Clock, Smartphone, CheckCircle, ShieldCheck, Gift, Package, Minus, Plus, Loader, ShoppingBag, Star } from 'lucide-react';
import { Offer } from '../data/mockData';
import { requestSmsCode, createReservation, getBusinessOffers, getOfferReviews, postOfferReview, updateOfferReview, deleteOfferReview, getCurrentUser } from '../api';

function normalizeVariantValues(values: any[]): { label: string; price?: number }[] {
  return (values ?? []).map((v: any) =>
    typeof v === 'string'
      ? { label: v }
      : { ...v, price: v.price != null ? parseFloat(String(v.price)) : undefined }
  );
}

function getVariantBase(offer: Offer, selected: Record<string, string>): number {
  let base = offer.discountedPrice;
  const varGroups: any[] = offer.variants ?? [];
  for (const group of varGroups) {
    const sel = selected[group.type];
    if (sel) {
      const vals = normalizeVariantValues(group.values ?? []);
      const choice = vals.find(v => v.label === sel);
      if (choice?.price != null) { base = parseFloat(String(choice.price)); break; }
    }
  }
  return base;
}

interface OfferDetailsModalProps {
  offer: Offer;
  onClose: () => void;
  onSuccess: () => void;
  isGuest?: boolean;
  onLogin?: () => void;
  cartMode?: boolean; // true = opened from cart checkout, skip add-to-cart button
  initialQuantity?: number;
  onViewCart?: () => void;
  onSelectOffer?: (offer: Offer) => void;
}

type ReservationStep = 'details' | 'sms' | 'success' | 'added';

export default function OfferDetailsModal({ offer, onClose, onSuccess, isGuest, onLogin, cartMode = false, initialQuantity, onViewCart, onSelectOffer }: OfferDetailsModalProps) {
  const [step, setStep]         = useState<ReservationStep>('details');
  const [code, setCode]         = useState('');
  const [devCode, setDevCode]   = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError]       = useState('');
  const [quantity, setQuantity] = useState(initialQuantity ?? 1);
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>({});
  const [allBusinessOffers, setAllBusinessOffers] = useState<Offer[]>([]);
  const [showCatPanel, setShowCatPanel]           = useState(false);

  // ── Avis ─────────────────────────────────────────────
  const [reviews, setReviews]               = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [myRating, setMyRating]             = useState(0);
  const [hoverRating, setHoverRating]       = useState(0);
  const [myComment, setMyComment]           = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewDeleting, setReviewDeleting]   = useState(false);
  const [reviewError, setReviewError]         = useState('');
  const [reviewDone, setReviewDone]           = useState(false);

  useEffect(() => {
    if (!offer.businessId) return;
    getBusinessOffers(offer.businessId).then((all: any[]) => {
      setAllBusinessOffers(
        all
          .filter((o: any) => String(o.id) !== String(offer.id))
          .map((o: any) => ({
            ...o,
            discountedPrice: parseFloat(o.discounted_price ?? o.discountedPrice ?? 0),
            originalPrice:   parseFloat(o.original_price   ?? o.originalPrice   ?? 0),
          }))
      );
    }).catch(() => {});
  }, [offer.id, offer.businessId]);

  useEffect(() => {
    setReviewsLoading(true);
    getOfferReviews(offer.id)
      .then(data => {
        setReviews(data);
        const me = getCurrentUser();
        const mine = me ? data.find((r: any) => r.user_id === me.id) : null;
        if (mine) {
          setMyRating(mine.rating);
          setMyComment(mine.comment ?? '');
          setReviewDone(false); // allow editing
        }
      })
      .catch(() => {})
      .finally(() => setReviewsLoading(false));
  }, [offer.id]);

  const myReview = (() => {
    const me = getCurrentUser();
    return me ? reviews.find((r: any) => r.user_id === me.id) : null;
  })();

  const avgRating = reviews.length
    ? reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length
    : 0;

  const handleDeleteReview = async () => {
    if (!window.confirm('Supprimer votre avis ?')) return;
    setReviewDeleting(true); setReviewError('');
    try {
      await deleteOfferReview(offer.id);
      setMyRating(0); setMyComment('');
      getOfferReviews(offer.id).then(data => setReviews(data)).catch(() => {});
    } catch (err: any) {
      setReviewError(err.message || 'Erreur lors de la suppression.');
    } finally { setReviewDeleting(false); }
  };

  const handleSubmitReview = async () => {
    if (myRating === 0) { setReviewError('Veuillez choisir une note.'); return; }
    setReviewSubmitting(true);
    setReviewError('');
    try {
      if (myReview) {
        await updateOfferReview(offer.id, { rating: myRating, comment: myComment.trim() || undefined });
      } else {
        await postOfferReview(offer.id, { rating: myRating, comment: myComment.trim() || undefined });
      }
      setReviewDone(true);
      getOfferReviews(offer.id).then(data => setReviews(data)).catch(() => {});
    } catch (err: any) {
      setReviewError(err.message || 'Erreur lors de la publication.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const sameCategoryOffers = allBusinessOffers.filter(
    (o: Offer) => o.category === offer.category
  );
  const otherCategoryOffers = allBusinessOffers.filter(
    (o: Offer) => o.category !== offer.category
  );

  const hasVariants = (offer.variants?.length ?? 0) > 0;
  const allVariantsSelected = !hasVariants || (offer.variants ?? []).every(g => selectedVariant[g.type]);
  const effectivePrice = hasVariants ? getVariantBase(offer, selectedVariant) : offer.discountedPrice;

  // Détecter si le produit est en kg (titre contient "(X kg)")
  const isKg = /\(\d+\.?\d*\s*kg\)/i.test(offer.title);
  const qtyStep = isKg ? 0.1 : 1;
  const minQty = isKg ? 0.1 : 1;
  const [reservationCode, setReservationCode] = useState('');
  // Nom enregistré sur le compte. null = profil pas encore chargé, '' = compte
  // sans nom — cas courant des commerçants, dont l'inscription ne collecte que
  // le nom du COMMERCE. Le commerçant appelle le client par son nom au retrait :
  // sans lui, la réservation arrive anonyme.
  const [userName, setUserName]   = useState<string | null>(null);
  const [buyerName, setBuyerName] = useState('');
  const needsBuyerName = !isGuest && userName === '';

  useEffect(() => {
    if (isGuest) return;
    const tok = localStorage.getItem('token');
    if (!tok) return;
    fetch(`${import.meta.env.VITE_API_URL ?? ""}/api/users/me`, { headers: { Authorization: `Bearer ${tok}` } })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setUserName(String(d.name ?? '').trim()); })
      .catch(() => {});
  }, [isGuest]);

  const handleReserveClick = async () => {
    if (isGuest) { onLogin?.(); onClose(); return; }
    if (!allVariantsSelected) {
      setError('Veuillez sélectionner toutes les variantes.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const data = await requestSmsCode();
      if (data.dev_code) setDevCode(data.dev_code); // affiche le code en dev
      setStep('sms');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi du SMS');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (code.length < 4) {
      setError('Veuillez entrer un code valide à 4 chiffres');
      return;
    }
    // Compte sans nom : le commerçant ne saurait pas à qui remettre le panier.
    const buyerName_ = buyerName.trim();
    if (needsBuyerName && buyerName_.length < 2) {
      setError('Veuillez indiquer votre nom.');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const data = await createReservation({
        offer_id: Number(offer.id),
        quantity,
        sms_code: code,
        ...(hasVariants && Object.keys(selectedVariant).length > 0 ? { selected_variant: selectedVariant } : {}),
        // Compte sans nom : le serveur l'enregistre, il n'est demandé qu'une fois.
        ...(buyerName_ ? { buyer_name: buyerName_ } : {}),
      });
      if (buyerName_) { setUserName(buyerName_); setBuyerName(''); }
      setReservationCode(data.reservation?.reservation_code ?? data.reservation_code ?? '');
      setStep('success');
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Code invalide ou expiré');
    } finally {
      setIsLoading(false);
    }
  };

  const incrementQuantity = () => { if (quantity < offer.itemsLeft) setQuantity(parseFloat((quantity + qtyStep).toFixed(1))); };
  const decrementQuantity = () => { if (quantity > minQty) setQuantity(parseFloat((quantity - qtyStep).toFixed(1))); };

  const totalPrice         = effectivePrice       * quantity;
  const totalOriginalPrice = offer.originalPrice  * quantity;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-xl"
      />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className="relative w-full max-w-lg bg-white/88 backdrop-blur-3xl border-2 border-white/70 rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-[0_24px_64px_rgba(0,0,0,0.35)] overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* iOS sheet handle */}
        <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 bg-medina/20 rounded-full" />
        </div>
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-white/20 backdrop-blur-sm border border-white/25 hover:bg-white/35 rounded-full flex items-center justify-center text-medina transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {step === 'details' && showCatPanel && (
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-black/8 shrink-0">
              <button
                onClick={() => setShowCatPanel(false)}
                className="w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center transition-all"
              >
                <X className="w-4 h-4 text-medina" />
              </button>
              <div>
                <p className="font-bold text-medina text-sm">{offer.category}</p>
                <p className="text-xs text-medina/50">chez {offer.restaurantName}</p>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-4 space-y-2">
              {sameCategoryOffers.length === 0 ? (
                <p className="text-center text-medina/50 text-sm py-8">Aucun autre article dans cette catégorie.</p>
              ) : sameCategoryOffers.map(rel => (
                <button
                  key={rel.id}
                  onClick={() => { if (onSelectOffer) { onClose(); onSelectOffer(rel); } }}
                  className="w-full flex items-center gap-3 bg-black/5 hover:bg-black/10 border border-black/8 rounded-2xl p-3 text-left transition-all active:scale-[0.98]"
                >
                  {rel.imageUrl ? (
                    <img src={rel.imageUrl} alt={rel.title} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-black/10 flex items-center justify-center shrink-0">
                      <Package className="w-6 h-6 text-medina/30" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-medina text-sm truncate">{rel.title}</p>
                    <p className="text-xs text-medina/50 mt-0.5">{rel.itemsLeft} restant{rel.itemsLeft > 1 ? 's' : ''}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-tunis-red text-sm">{rel.discountedPrice.toFixed(2)} DT</p>
                    {rel.originalPrice > rel.discountedPrice && (
                      <p className="text-xs text-medina/40 line-through">{rel.originalPrice.toFixed(2)}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'details' && !showCatPanel && (
          <>
            <div className="relative h-64 shrink-0">
              <img 
                src={offer.imageUrl} 
                alt={offer.title} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-medina/80 to-transparent"></div>
              <div className="absolute bottom-4 left-6 right-6">
                <div className="flex flex-wrap gap-2 mb-3">
                  <span className="bg-tunis-red text-jasmin text-xs font-bold px-3 py-1 rounded-full shadow-md">
                    {offer.itemsLeft} restants
                  </span>
                  <span className="bg-jasmin/90 text-medina text-xs font-bold px-3 py-1 rounded-full shadow-md flex items-center">
                    {offer.itemType === 'Surprise Box' ? <Gift className="w-3 h-3 mr-1" /> : <Package className="w-3 h-3 mr-1" />}
                    {offer.itemType === 'Surprise Box' ? 'Boîte Surprise' : 'Produit Spécifique'}
                  </span>
                  {offer.category && offer.category !== 'All' && (
                    <button
                      onClick={() => setShowCatPanel(true)}
                      className="bg-white/20 backdrop-blur-sm border border-white/30 text-jasmin text-xs font-bold px-3 py-1 rounded-full shadow-md hover:bg-white/30 transition-all flex items-center gap-1"
                    >
                      {offer.category}
                      {sameCategoryOffers.length > 0 && (
                        <span className="bg-jasmin/25 rounded-full px-1.5 py-0.5 text-[10px]">
                          +{sameCategoryOffers.length}
                        </span>
                      )}
                    </button>
                  )}
                </div>
                <h2 className="text-3xl font-display font-bold text-jasmin leading-tight">
                  {offer.title}
                </h2>
                <p className="text-jasmin/90 font-medium">{offer.restaurantName}</p>
              </div>
            </div>

            <div className="p-6 overflow-y-auto">
              <p className="text-medina/80 mb-6 leading-relaxed">
                {offer.description}
              </p>

              {/* Variant selector */}
              {hasVariants && (offer.variants ?? []).map((group: any) => (
                <div key={group.type} className="mb-4">
                  <p className="text-sm font-semibold text-medina mb-2">{group.type}</p>
                  <div className="flex flex-wrap gap-2">
                    {normalizeVariantValues(group.values ?? []).map((val) => {
                      const isSelected = selectedVariant[group.type] === val.label;
                      const hasDiffPrice = val.price != null;
                      return (
                        <button
                          key={val.label}
                          type="button"
                          onClick={() => setSelectedVariant(s => ({ ...s, [group.type]: val.label }))}
                          className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                            isSelected
                              ? 'bg-tunis-red text-jasmin border-tunis-red shadow-md shadow-tunis-red/20'
                              : 'bg-black/5 text-medina border-black/10 hover:bg-black/10'
                          }`}
                        >
                          {val.label}
                          {hasDiffPrice && (
                            <span className={`ml-1.5 text-xs font-bold ${isSelected ? 'text-jasmin/80' : 'text-olive'}`}>
                              {val.price!.toFixed(2)} DT
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="space-y-4 mb-8 bg-black/5 p-4 rounded-2xl border border-black/8">
                <div className="flex items-center text-medina">
                  <div className="w-10 h-10 rounded-full bg-black/5 border border-black/8 flex items-center justify-center mr-4 shrink-0">
                    <MapPin className="w-5 h-5 text-olive" />
                  </div>
                  <div>
                    <p className="text-sm text-medina/60 font-medium">Lieu de retrait</p>
                    <p className="font-medium">{offer.address}</p>
                  </div>
                </div>
                <div className="flex items-center text-medina">
                  <div className="w-10 h-10 rounded-full bg-black/5 border border-black/8 flex items-center justify-center mr-4 shrink-0">
                    <Clock className="w-5 h-5 text-saffron" />
                  </div>
                  <div>
                    <p className="text-sm text-medina/60 font-medium">Heure de retrait</p>
                    <p className="font-medium">{offer.pickupTime}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-medina/60 text-sm font-medium mb-1">Prix Total</p>
                  <div className="flex items-baseline">
                    <span className="text-3xl font-display font-bold text-tunis-red mr-2">
                      {totalPrice.toFixed(2)}
                    </span>
                    <span className="text-tunis-red font-medium">{offer.currency}</span>
                    {offer.itemType !== 'Surprise Box' && (
                      <span className="text-medina/40 line-through text-sm ml-3">
                        {totalOriginalPrice.toFixed(2)} {offer.currency}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center bg-black/5 rounded-full border border-black/8 p-1">
                  <button 
                    onClick={decrementQuantity}
                    disabled={quantity <= minQty}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-medina hover:bg-medina/5 disabled:opacity-50 disabled:hover:bg-transparent transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-bold text-medina">
                    {isKg ? `${quantity} kg` : quantity}
                  </span>
                  <button 
                    onClick={incrementQuantity}
                    disabled={quantity >= offer.itemsLeft}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-medina hover:bg-medina/5 disabled:opacity-50 disabled:hover:bg-transparent transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>


              <button
                onClick={handleReserveClick}
                disabled={isLoading}
                className={`w-full py-4 rounded-2xl font-bold text-lg transition-all flex items-center justify-center active:scale-[0.98] ${cartMode ? 'bg-tunis-red hover:bg-tunis-red/90 text-jasmin shadow-lg shadow-tunis-red/20' : 'bg-white/15 backdrop-blur-sm hover:bg-white/25 border border-white/20 text-medina text-base'}`}
              >
                {isLoading ? (
                  <div className="w-6 h-6 border-2 border-current/30 border-t-current rounded-full animate-spin"></div>
                ) : (
                  cartMode
                    ? `Réserver ${isKg ? quantity + ' kg' : quantity + (quantity > 1 ? ' articles' : ' article')}`
                    : 'Réserver directement'
                )}
              </button>

              {/* ── Même catégorie, même commerçant ── */}
              {sameCategoryOffers.length > 0 && onSelectOffer && (
                <div className="mt-8">
                  <h4 className="text-sm font-bold text-medina/60 uppercase tracking-wider mb-3">
                    Autres {offer.category} chez {offer.restaurantName}
                  </h4>
                  <div className="space-y-2">
                    {sameCategoryOffers.map(rel => (
                      <button
                        key={rel.id}
                        onClick={() => { onClose(); onSelectOffer(rel); }}
                        className="w-full flex items-center gap-3 bg-black/5 hover:bg-black/10 border border-black/8 rounded-2xl p-3 text-left transition-all active:scale-[0.98]"
                      >
                        {rel.imageUrl ? (
                          <img src={rel.imageUrl} alt={rel.title} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-black/10 flex items-center justify-center shrink-0">
                            <Package className="w-6 h-6 text-medina/30" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-medina text-sm truncate">{rel.title}</p>
                          <p className="text-xs text-medina/50 mt-0.5">{rel.itemsLeft} restant{rel.itemsLeft > 1 ? 's' : ''}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-bold text-tunis-red text-sm">{rel.discountedPrice.toFixed(2)} DT</p>
                          {rel.originalPrice > rel.discountedPrice && (
                            <p className="text-xs text-medina/40 line-through">{rel.originalPrice.toFixed(2)}</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Autres catégories, même commerçant ── */}
              {otherCategoryOffers.length > 0 && onSelectOffer && (
                <div className="mt-6">
                  <h4 className="text-sm font-bold text-medina/60 uppercase tracking-wider mb-3">
                    Autres articles chez {offer.restaurantName}
                  </h4>
                  <div className="space-y-2">
                    {otherCategoryOffers.map(rel => (
                      <button
                        key={rel.id}
                        onClick={() => { onClose(); onSelectOffer(rel); }}
                        className="w-full flex items-center gap-3 bg-black/5 hover:bg-black/10 border border-black/8 rounded-2xl p-3 text-left transition-all active:scale-[0.98]"
                      >
                        {rel.imageUrl ? (
                          <img src={rel.imageUrl} alt={rel.title} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-black/10 flex items-center justify-center shrink-0">
                            <Package className="w-6 h-6 text-medina/30" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-medina text-sm truncate">{rel.title}</p>
                          <span className="inline-block text-[10px] font-semibold text-medina/40 bg-black/5 rounded-full px-2 py-0.5 mt-0.5">{rel.category}</span>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-bold text-tunis-red text-sm">{rel.discountedPrice.toFixed(2)} DT</p>
                          {rel.originalPrice > rel.discountedPrice && (
                            <p className="text-xs text-medina/40 line-through">{rel.originalPrice.toFixed(2)}</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Avis clients ──────────────────────────────── */}
              <div className="mt-8 pt-6 border-t border-black/8">
                {/* En-tête */}
                <div className="flex items-center gap-2 mb-4">
                  <h4 className="font-display font-bold text-medina">Avis clients</h4>
                  {reviews.length > 0 && (
                    <span className="text-sm text-medina/40">({reviews.length})</span>
                  )}
                  {reviews.length > 0 && (
                    <div className="flex items-center gap-1 ml-auto">
                      <Star className="w-4 h-4 text-saffron fill-saffron" />
                      <span className="font-bold text-medina text-sm">{avgRating.toFixed(1)}</span>
                    </div>
                  )}
                </div>

                {/* Liste des avis */}
                {reviewsLoading ? (
                  <div className="flex justify-center py-4">
                    <div className="w-5 h-5 border-2 border-medina/20 border-t-medina/50 rounded-full animate-spin" />
                  </div>
                ) : reviews.length === 0 ? (
                  <p className="text-medina/40 text-sm text-center py-3 mb-4">
                    Aucun avis pour le moment. Soyez le premier !
                  </p>
                ) : (
                  <div className="space-y-3 mb-5">
                    {reviews.map((rv: any) => (
                      <div key={rv.id} className="bg-black/[0.04] border border-black/8 rounded-2xl p-3">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex gap-0.5">
                            {[1,2,3,4,5].map(s => (
                              <Star key={s} className={`w-3.5 h-3.5 ${s <= rv.rating ? 'text-saffron fill-saffron' : 'text-black/15'}`} />
                            ))}
                          </div>
                          <span className="text-[11px] text-medina/35">
                            {new Date(rv.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-medina/50 mb-1">{rv.reviewer_name}</p>
                        {rv.comment && (
                          <p className="text-sm text-medina/75 leading-relaxed">{rv.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Formulaire de soumission */}
                {!isGuest && !reviewDone && (
                  <div className="bg-black/[0.04] border border-black/8 rounded-2xl p-4">
                    <p className="font-semibold text-medina text-sm mb-3">
                      {myReview ? 'Modifier votre avis' : 'Laisser un avis'}
                    </p>
                    <div className="flex gap-1.5 mb-3">
                      {[1,2,3,4,5].map(s => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setMyRating(s)}
                          onMouseEnter={() => setHoverRating(s)}
                          onMouseLeave={() => setHoverRating(0)}
                          className="transition-transform active:scale-90"
                        >
                          <Star
                            className={`w-8 h-8 transition-all ${
                              s <= (hoverRating || myRating)
                                ? 'text-saffron fill-saffron scale-110'
                                : 'text-black/20 hover:text-saffron/50'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={myComment}
                      onChange={e => setMyComment(e.target.value)}
                      placeholder="Votre commentaire (optionnel)..."
                      maxLength={300}
                      rows={3}
                      className="w-full bg-white/70 border border-black/10 rounded-xl px-3 py-2 text-sm text-medina placeholder:text-medina/35 focus:outline-none focus:border-olive/40 resize-none"
                    />
                    <div className="flex items-center justify-between mt-1 mb-3">
                      {reviewError
                        ? <p className="text-tunis-red text-xs">{reviewError}</p>
                        : <span />
                      }
                      <span className="text-[11px] text-medina/30">{myComment.length}/300</span>
                    </div>
                    <div className="flex gap-2">
                      {myReview && (
                        <button
                          onClick={handleDeleteReview}
                          disabled={reviewDeleting}
                          className="px-4 py-2.5 rounded-xl font-bold text-sm border border-red-200 text-red-500 hover:bg-red-50 transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                          {reviewDeleting ? <Loader className="w-4 h-4 animate-spin" /> : 'Supprimer'}
                        </button>
                      )}
                      <button
                        onClick={handleSubmitReview}
                        disabled={reviewSubmitting || myRating === 0}
                        className="flex-1 bg-olive hover:bg-olive/90 disabled:bg-black/10 disabled:text-medina/30 text-jasmin py-2.5 rounded-xl font-bold text-sm transition-all active:scale-[0.98]"
                      >
                        {reviewSubmitting
                          ? <Loader className="w-4 h-4 animate-spin mx-auto" />
                          : myReview ? 'Mettre à jour' : 'Publier mon avis'
                        }
                      </button>
                    </div>
                  </div>
                )}

                {reviewDone && (
                  <div className="flex items-center justify-between bg-olive/10 border border-olive/20 rounded-2xl px-4 py-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-olive shrink-0" />
                      <p className="text-sm text-olive font-medium">
                        {myReview ? 'Avis mis à jour !' : 'Merci pour votre avis !'}
                      </p>
                    </div>
                    <button
                      onClick={() => setReviewDone(false)}
                      className="text-xs text-olive/70 underline hover:text-olive"
                    >
                      Modifier
                    </button>
                  </div>
                )}

                {isGuest && (
                  <button
                    onClick={() => { onLogin?.(); onClose(); }}
                    className="text-sm text-tunis-red underline hover:text-medina transition-colors"
                  >
                    Connectez-vous pour laisser un avis
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {step === 'sms' && (
          <div className="p-8 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-black/5 border border-black/8 rounded-full flex items-center justify-center mb-6">
              <Smartphone className="w-10 h-10 text-saffron" />
            </div>
            <h3 className="text-2xl font-display font-bold text-medina mb-2">
              Vérifiez votre numéro
            </h3>
            <p className="text-medina/70 mb-8 max-w-xs">
              Nous avons envoyé un code de confirmation à 4 chiffres sur votre numéro de téléphone.
            </p>

            {/* Compte sans nom : demandé ici, juste avant la création de la
                réservation, pour que le refus du serveur ne survienne jamais. */}
            {needsBuyerName && (
              <div className="w-full max-w-xs mb-4 text-left">
                <label className="block text-sm font-medium text-medina mb-1.5">
                  Votre nom <span className="text-tunis-red">*</span>
                </label>
                <input
                  type="text"
                  value={buyerName}
                  onChange={e => setBuyerName(e.target.value)}
                  placeholder="Nom et prénom"
                  className="w-full text-base text-medina bg-black/5 border-2 border-black/10 rounded-2xl px-4 py-3 focus:border-tunis-red focus:outline-none transition-all"
                />
                <p className="text-xs text-medina/40 mt-1.5">
                  Votre compte n'a pas encore de nom. Le commerçant en a besoin pour vous remettre votre panier.
                </p>
              </div>
            )}

            <div className="w-full max-w-xs mb-6">
              <input
                type="text"
                maxLength={4}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="0000"
                className="w-full text-center text-4xl tracking-[0.5em] font-mono font-bold text-medina bg-black/5 border-2 border-black/10 rounded-2xl py-4 focus:border-tunis-red focus:outline-none transition-all"
              />
              {error && <p className="text-tunis-red text-sm mt-2 font-medium">{error}</p>}
              {devCode && (
                <p className="text-olive text-sm mt-2 font-medium text-center bg-white/15 backdrop-blur-sm border border-olive/20 rounded-xl py-2">
                  🔧 Code dev : <strong>{devCode}</strong>
                </p>
              )}
            </div>

            <button 
              onClick={handleVerifyCode}
              disabled={isLoading || code.length < 4}
              className="w-full max-w-xs bg-olive hover:bg-olive/90 disabled:bg-white/10 disabled:text-medina/30 text-jasmin py-4 rounded-2xl font-bold text-lg transition-all shadow-lg shadow-olive/20 flex items-center justify-center active:scale-[0.98]"
            >
              {isLoading ? (
                <Loader className="w-6 h-6 animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5 mr-2" />
                  Confirmer la réservation
                </>
              )}
            </button>
            
            <button
              disabled={resendLoading}
              onClick={async () => {
                setResendLoading(true);
                setError('');
                try {
                  const data = await requestSmsCode();
                  if (data.dev_code) setDevCode(data.dev_code);
                  setCode('');
                } catch (err: any) {
                  setError(err.message || 'Impossible de renvoyer le SMS');
                } finally { setResendLoading(false); }
              }}
              className="mt-3 text-olive hover:text-olive/80 font-medium text-sm transition-colors disabled:opacity-50"
            >
              {resendLoading ? 'Envoi…' : 'Renvoyer le code SMS'}
            </button>
            <button
              onClick={() => setStep('details')}
              className="mt-2 text-medina/60 hover:text-medina font-medium text-sm transition-colors"
            >
              Retour aux détails
            </button>
          </div>
        )}

        {step === 'success' && (
          <div className="p-8 flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', damping: 15, stiffness: 200, delay: 0.1 }}
              className="w-24 h-24 bg-black/5 border border-black/8 rounded-full flex items-center justify-center mb-6"
            >
              <CheckCircle className="w-12 h-12 text-olive" />
            </motion.div>
            <h3 className="text-3xl font-display font-bold text-medina mb-2">
              Confirmé !
            </h3>
            <p className="text-medina/70 mb-8 max-w-xs">
              Votre réservation de <strong>{isKg ? quantity + ' kg' : quantity + (quantity > 1 ? ' articles' : ' article')}</strong> chez <strong>{offer.restaurantName}</strong> est confirmée.
            </p>

            <div className="w-full bg-black/5 p-4 rounded-2xl border border-black/8 mb-8 text-left">
              {reservationCode && (
                <div className="flex items-center justify-between mb-3 pb-3 border-b border-white/20">
                  <span className="text-sm text-medina/60 font-medium">Code réservation</span>
                  <span className="font-bold text-tunis-red text-lg tracking-widest">#{reservationCode}</span>
                </div>
              )}
              <div className="flex items-center text-medina mb-3">
                <Clock className="w-5 h-5 text-saffron mr-3 shrink-0" />
                <span className="font-medium">{offer.pickupTime}</span>
              </div>
              <div className="flex items-center text-medina">
                <MapPin className="w-5 h-5 text-olive mr-3 shrink-0" />
                <span className="font-medium">{offer.address}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full bg-medina hover:bg-medina/90 text-jasmin py-4 rounded-2xl font-bold text-lg transition-all shadow-lg shadow-medina/20 active:scale-[0.98]"
            >
              Terminé
            </button>
          </div>
        )}

        {step === 'added' && (
          <div className="p-8 flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', damping: 15, stiffness: 200, delay: 0.1 }}
              className="w-24 h-24 bg-black/5 border border-black/8 rounded-full flex items-center justify-center mb-6"
            >
              <ShoppingBag className="w-12 h-12 text-olive" />
            </motion.div>
            <h3 className="text-2xl font-display font-bold text-medina mb-2">Ajouté au panier !</h3>
            <p className="text-medina/70 mb-8 max-w-xs">
              <strong>{isKg ? quantity + ' kg' : quantity + (quantity > 1 ? ' articles' : ' article')}</strong> de <strong>{offer.title}</strong> sont dans votre panier.
            </p>
            <button
              onClick={() => { onClose(); onViewCart?.(); }}
              className="w-full bg-olive hover:bg-olive/90 text-jasmin py-4 rounded-2xl font-bold text-lg transition-all shadow-lg shadow-olive/20 active:scale-[0.98]"
            >
              Voir le panier
            </button>
            <button
              onClick={onClose}
              className="w-full mt-3 py-3 rounded-2xl font-semibold text-medina/60 hover:text-medina hover:bg-white/10 text-sm transition-all"
            >
              Continuer mes achats
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

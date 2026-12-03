import { useEffect, useMemo, useState, useCallback } from 'react';
import { List, Map as MapIcon, Search, Gift, Package } from 'lucide-react';
import Header, { View } from './components/Header';
import Hero from './components/Hero';
import CategoryFilter from './components/CategoryFilter';
import OfferCard from './components/OfferCard';
import OfferDetailsModal from './components/OfferDetailsModal';
import MapView from './components/MapView';
import PartnersList from './components/PartnersList';
import BusinessPublicPage from './components/BusinessPublicPage';
import MyReservations from './components/MyReservations';
import BusinessDashboard from './components/BusinessDashboard';
import Auth from './components/Auth';
import Footer from './components/Footer';
import { SkeletonOfferCard } from './components/Skeleton';
import { Category, ItemType, Offer } from './data/mockData';
import { getOffers, getCurrentUser, logout } from './api';
import { adaptOffer } from './utils/offers';

export default function App() {
  const [user, setUser] = useState<any>(() => getCurrentUser());
  const role: 'customer' | 'business' | null = user?.role ?? null;

  const [view, setView] = useState<View>(role === 'business' ? 'business-dashboard' : 'discover');
  const [prevView, setPrevView] = useState<View>('discover');
  const [businessId, setBusinessId] = useState<string | number | null>(null);
  const [showAuth, setShowAuth] = useState(false);

  // Filtres de la page « Offres »
  const [city, setCity] = useState('');
  const [category, setCategory] = useState<Category>('All');
  const [itemType, setItemType] = useState<ItemType | 'All'>('All');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'list' | 'map'>('list');

  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Offer | null>(null);

  const fetchOffers = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await getOffers({
        city, category: category === 'All' ? '' : category, item_type: itemType === 'All' ? '' : itemType,
      });
      setOffers(data.map(adaptOffer));
    } catch (e: any) { setError(e.message || 'Impossible de charger les offres.'); }
    finally { setLoading(false); }
  }, [city, category, itemType]);

  useEffect(() => { fetchOffers(); }, [fetchOffers]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? offers.filter(o => `${o.title} ${o.restaurantName} ${o.description}`.toLowerCase().includes(q)) : offers;
  }, [offers, query]);

  function navigate(v: View) { setView(v); window.scrollTo({ top: 0 }); }
  function openBusiness(id: string | number) { setPrevView(view); setBusinessId(id); navigate('business-public'); }

  function handleAuthDone(u: any) {
    setUser(u); setShowAuth(false);
    navigate(u.role === 'business' ? 'business-dashboard' : 'discover');
    fetchOffers();
  }
  function handleLogout() { logout(); setUser(null); navigate('discover'); }

  // Les vues commerçant / client sont protégées par rôle
  const safeView: View =
    (view === 'business-dashboard' && role !== 'business') ||
    (view === 'my-reservations' && role !== 'customer') ? 'discover' : view;

  return (
    <div className="min-h-screen flex flex-col">
      <Header view={safeView} role={role} userLabel={user?.businessName ?? user?.name ?? user?.phone}
              onNavigate={navigate} onLogin={() => setShowAuth(true)} onLogout={handleLogout} />

      <main className="flex-1">
        {safeView === 'discover' && (
          <>
            <Hero selectedCity={city} onCityChange={setCity} searchQuery={query} onSearchChange={setQuery} />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
              <CategoryFilter selectedCategory={category} onSelectCategory={setCategory} />

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-medina/40" />
                  <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher une offre ou un commerce…"
                         className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-medina/15 bg-jasmin text-sm focus:outline-none focus:border-olive" />
                </div>
                {([['All', 'Tout', null], ['Specific Product', 'Produits', Package], ['Surprise Box', 'Surprise', Gift]] as const).map(([v, label, Icon]) => (
                  <button key={v} onClick={() => setItemType(v as ItemType | 'All')}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold ${itemType === v ? 'bg-tunis-red text-jasmin' : 'bg-jasmin text-medina/70 border border-medina/10'}`}>
                    {Icon && <Icon className="w-4 h-4" />}{label}
                  </button>
                ))}
                <div className="flex rounded-xl overflow-hidden border border-medina/10 bg-jasmin">
                  <button onClick={() => setMode('list')} className={`p-2.5 ${mode === 'list' ? 'bg-medina text-jasmin' : 'text-medina/60'}`}><List className="w-4 h-4" /></button>
                  <button onClick={() => setMode('map')} className={`p-2.5 ${mode === 'map' ? 'bg-medina text-jasmin' : 'text-medina/60'}`}><MapIcon className="w-4 h-4" /></button>
                </div>
              </div>

              {error && <p className="text-tunis-red text-sm">{error}</p>}

              {mode === 'map' ? (
                <MapView offers={shown} onOfferClick={setSelected} />
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {loading && Array.from({ length: 8 }).map((_, i) => <SkeletonOfferCard key={i} />)}
                  {!loading && shown.map(o => (
                    <OfferCard key={o.id} offer={o} onClick={() => setSelected(o)} onBusinessClick={openBusiness} />
                  ))}
                  {!loading && shown.length === 0 && !error && (
                    <p className="col-span-full text-center text-medina/60 py-12">Aucune offre ne correspond à ta recherche.</p>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {safeView === 'partners' && <PartnersList onOpen={openBusiness} />}
        {safeView === 'my-reservations' && <MyReservations />}
        {safeView === 'business-dashboard' && <BusinessDashboard category={user?.businessType ?? 'Restaurant'} />}
        {safeView === 'business-public' && businessId != null && (
          <BusinessPublicPage businessId={businessId} onBack={() => navigate(prevView)} onOfferClick={setSelected} />
        )}
      </main>

      <Footer />

      {selected && (
        <OfferDetailsModal
          offer={selected}
          isGuest={!role}
          onLogin={() => setShowAuth(true)}
          onClose={() => setSelected(null)}
          onSuccess={fetchOffers}
          onSelectOffer={setSelected}
        />
      )}
      {showAuth && <Auth onClose={() => setShowAuth(false)} onDone={handleAuthDone} />}
    </div>
  );
}

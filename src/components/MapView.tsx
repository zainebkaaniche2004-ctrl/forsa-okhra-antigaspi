import { useEffect, useRef, useState } from 'react';
import { Offer } from '../data/mockData';
import { Loader } from 'lucide-react';

interface MapViewProps {
  offers: Offer[];
  onOfferClick: (offer: Offer) => void;
}

// Coordonnées par défaut des villes tunisiennes
const CITY_COORDS: Record<string, [number, number]> = {
  'Sfax': [34.74, 10.76], 'Tunis': [36.81, 10.18], 'Sousse': [35.83, 10.64],
  'Monastir': [35.78, 10.83], 'Bizerte': [37.27, 9.87], 'Gabès': [33.88, 10.10],
  'Kairouan': [35.68, 10.10], 'Gafsa': [34.42, 8.78], 'Nabeul': [36.45, 10.73],
  'Ariana': [36.86, 10.19], 'Ben Arous': [36.75, 10.22], 'Médenine': [33.35, 10.50],
};

// Géocode une adresse → [lat, lng]

export default function MapView({ offers, onOfferClick }: MapViewProps) {
  const mapDivRef   = useRef<HTMLDivElement>(null);
  const leafletRef  = useRef<any>(null);
  const [geocoding, setGeocoding] = useState(true);
  const [geocodedOffers, setGeocodedOffers] = useState<(Offer & { coords: [number, number] })[]>([]);

  // ── Résolution des coordonnées ────────────────────────
  useEffect(() => {
    if (offers.length === 0) { setGeocoding(false); return; }
    setGeocoding(true);

    // Séparer les offres avec coords BDD des offres sans
    const withCoords: typeof offers = [];
    const withoutCoords: typeof offers = [];

    offers.forEach(o => {
      if (o.coordinates && o.coordinates[0] !== 0 && o.coordinates[1] !== 0) {
        withCoords.push(o);
      } else {
        withoutCoords.push(o);
      }
    });

    // Offres avec coords BDD → pas besoin de géocoder
    const resolved1 = withCoords.map(o => ({
      ...o,
      coords: o.coordinates as [number, number]
    }));

    // Offres sans coords → fallback ville immédiat (pas de Nominatim)
    const resolved2 = withoutCoords.map(o => ({
      ...o,
      coords: (CITY_COORDS[o.city] ?? [34.74, 10.76]) as [number, number]
    }));

    setGeocodedOffers([...resolved1, ...resolved2]);
    setGeocoding(false);
  }, [offers]);

  // ── Étape 2 : initialiser la carte Leaflet ────────────
  useEffect(() => {
    if (geocoding || !mapDivRef.current) return;

    import('leaflet').then(L => {
      // CSS Leaflet
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id   = 'leaflet-css';
        link.rel  = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
        document.head.appendChild(link);
      }

      // Fix z-index popup
      if (!document.getElementById('leaflet-popup-fix')) {
        const style = document.createElement('style');
        style.id = 'leaflet-popup-fix';
        style.textContent = `
          .leaflet-popup { z-index: 9999 !important; }
          .leaflet-popup-content-wrapper { border-radius: 16px !important; box-shadow: 0 10px 30px rgba(0,0,0,0.2) !important; }
          .leaflet-popup-content { margin: 10px !important; }
        `;
        document.head.appendChild(style);
      }

      // Détruire ancienne instance
      if (leafletRef.current) { leafletRef.current.remove(); leafletRef.current = null; }

      // Centre : première offre géocodée ou Sfax par défaut
      const center: [number, number] = geocodedOffers[0]?.coords ?? [34.74, 10.76];

      const map = L.map(mapDivRef.current!, {
        center,
        zoom: 14,
        scrollWheelZoom: false,
      });
      leafletRef.current = map;

      L.tileLayer(
        'https://mt1.google.com/vt/lyrs=r&x={x}&y={y}&z={z}',
        { attribution: '&copy; Google Maps', maxZoom: 20 }
      ).addTo(map);

      // Ajouter les marqueurs
      geocodedOffers.forEach(offer => {
        const icon = L.divIcon({
          className: '',
          html: `<div style="
            background:${offer.soldOut ? '#9ca3af' : '#C83B3B'};
            width:36px;height:36px;border-radius:50%;
            border:3px solid white;
            box-shadow:0 4px 10px rgba(0,0,0,0.3);
            display:flex;align-items:center;justify-content:center;
            color:white;font-size:16px;
          ">📍</div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 36],
          popupAnchor: [0, -40],
        });

        const marker = L.marker(offer.coords, { icon }).addTo(map);

        const popup = L.popup({ maxWidth: 240, className: 'custom-popup' }).setContent(`
          <div style="width:220px;font-family:Inter,sans-serif;padding:4px;">
            <div style="height:100px;border-radius:10px;overflow:hidden;margin-bottom:10px;">
              <img src="${offer.imageUrl || '/image/resturant.jpg'}"
                   style="width:100%;height:100%;object-fit:cover;" />
            </div>
            <div style="font-weight:700;font-size:15px;color:#2D2D2D;margin-bottom:2px;">
              ${offer.restaurantName}
            </div>
            <div style="font-size:12px;color:#666;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${offer.title}
            </div>
            <div style="font-size:11px;color:#888;margin-bottom:6px;">
              📍 ${offer.address}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <span style="font-size:11px;color:#888;">⏱ ${offer.pickupTime.split(',')[0]}</span>
              <span style="font-weight:700;color:#C83B3B;font-size:15px;">
                ${offer.discountedPrice.toFixed(2)} TND
              </span>
            </div>
            <button id="btn-${offer.id}" style="
              width:100%;padding:8px;border-radius:8px;border:none;
              background:${offer.soldOut ? '#e5e7eb' : '#4A7C59'};
              color:${offer.soldOut ? '#9ca3af' : 'white'};
              font-weight:600;font-size:13px;
              cursor:${offer.soldOut ? 'not-allowed' : 'pointer'};
            ">${offer.soldOut ? 'Épuisé' : 'Voir les détails'}</button>
          </div>
        `);

        marker.bindPopup(popup);

        if (!offer.soldOut) {
          marker.on('popupopen', () => {
            setTimeout(() => {
              const btn = document.getElementById(`btn-${offer.id}`);
              if (btn) btn.onclick = () => { map.closePopup(); onOfferClick(offer); };
            }, 50);
          });
        }
      });

      // Ajuster la vue pour inclure tous les marqueurs
      if (geocodedOffers.length > 1) {
        const bounds = L.latLngBounds(geocodedOffers.map(o => o.coords));
        map.fitBounds(bounds, { padding: [40, 40] });
      }
    });

    return () => {
      if (leafletRef.current) { leafletRef.current.remove(); leafletRef.current = null; }
    };
  }, [geocodedOffers, geocoding]);

  return (
    <div className="relative w-full rounded-3xl overflow-hidden border border-medina/10 shadow-sm" style={{ height: 600, zIndex: 0, isolation: 'isolate' }}>
      {geocoding && (
        <div className="absolute inset-0 bg-sand/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-3">
          <Loader className="w-8 h-8 text-tunis-red animate-spin" />
          <p className="text-medina/60 font-medium text-sm">Localisation des commerçants...</p>
        </div>
      )}
      <div ref={mapDivRef} style={{ height: '100%', width: '100%' }} />
    </div>
  );
}

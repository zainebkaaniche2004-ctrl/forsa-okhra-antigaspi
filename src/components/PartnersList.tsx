import { useEffect, useState } from 'react';
import { getPartners } from '../api';
import { getBusinessImage } from '../utils/images';
import { Star, MapPin } from 'lucide-react';

export default function PartnersList({ onOpen }: { onOpen: (id: number) => void }) {
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => { getPartners().then(setRows).catch(() => setRows([])); }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-3xl font-bold text-medina">Nos partenaires</h1>
      {rows === null && <p className="text-medina/60">Chargement…</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {rows?.map(b => (
          <button key={b.id} onClick={() => onOpen(b.id)}
                  className="text-left bg-jasmin rounded-2xl overflow-hidden border border-medina/5 shadow-sm hover:shadow-lg transition-shadow">
            <img src={getBusinessImage(b.logo_url, b.type)} alt={b.name} className="h-40 w-full object-cover" />
            <div className="p-4 space-y-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-medina">{b.name}</h3>
                <span className="flex items-center gap-1 text-sm font-bold"><Star className="w-4 h-4 fill-saffron text-saffron" />{Number(b.rating || 0).toFixed(1)}</span>
              </div>
              <p className="text-sm text-medina/70">{b.type}</p>
              <p className="text-xs text-medina/60 flex items-center gap-1"><MapPin className="w-3 h-3" />{b.city}</p>
              <p className="text-xs font-bold text-olive pt-1">{b.active_offers} offre(s) active(s)</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

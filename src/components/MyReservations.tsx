import { useEffect, useState } from 'react';
import { getMyReservations, updateReservationStatus } from '../api';
import { getOfferImage } from '../utils/images';
import { Clock, MapPin } from 'lucide-react';

const LABEL: Record<string, { text: string; cls: string }> = {
  pending:   { text: 'À retirer', cls: 'bg-saffron/20 text-saffron' },
  completed: { text: 'Retirée',   cls: 'bg-olive/15 text-olive' },
  cancelled: { text: 'Annulée',   cls: 'bg-medina/10 text-medina/60' },
};

export default function MyReservations() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');

  const load = () => getMyReservations().then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  async function cancel(id: number) {
    if (!window.confirm('Annuler cette réservation ?')) return;
    try { await updateReservationStatus(id, 'cancelled'); load(); } catch (e: any) { setError(e.message); }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
      <h1 className="text-3xl font-bold text-medina">Mes réservations</h1>
      {error && <p className="text-tunis-red text-sm">{error}</p>}
      {rows === null && !error && <p className="text-medina/60">Chargement…</p>}
      {rows?.length === 0 && <p className="text-medina/60">Aucune réservation pour le moment.</p>}
      {rows?.map(r => (
        <div key={r.id} className="bg-jasmin rounded-2xl p-4 flex gap-4 border border-medina/5 shadow-sm">
          <img src={getOfferImage(r.image_url)} alt="" className="w-24 h-24 rounded-xl object-cover shrink-0" />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold text-medina truncate">{r.title}</h3>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${LABEL[r.status]?.cls}`}>{LABEL[r.status]?.text}</span>
            </div>
            <p className="text-sm text-medina/70">{r.business_name} · {r.quantity} × {Number(r.discounted_price).toFixed(2)} TND</p>
            <p className="text-xs text-medina/60 flex items-center gap-1"><MapPin className="w-3 h-3" />{r.address}, {r.city}</p>
            <p className="text-xs text-medina/60 flex items-center gap-1"><Clock className="w-3 h-3" />{r.pickup_time}</p>
            {r.status === 'pending' && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-sm">Code de retrait : <b className="text-lg tracking-widest text-tunis-red">{r.reservation_code}</b></span>
                <button onClick={() => cancel(r.id)} className="text-xs text-medina/60 underline">Annuler</button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

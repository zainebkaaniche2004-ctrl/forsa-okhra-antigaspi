import { useEffect, useState } from 'react';
import { Plus, Trash2, Loader, Package, Gift, Check, X, Eye, EyeOff } from 'lucide-react';
import {
  getMyOffers, createOffer, updateOffer, deleteOffer,
  getBusinessReservations, updateReservationStatus, getBusinessDashboard,
} from '../api';
import { getOfferImage } from '../utils/images';

const PICKUPS = ['Tous les jours 18:00 - 19:30', 'Tous les jours 19:00 - 20:30', 'Tous les jours 21:00 - 22:30'];
const EMPTY = { title: '', description: '', item_type: 'Specific Product', original_price: '', discounted_price: '', items_left: '', pickup_time: PICKUPS[0], valid_days: '3' };

export default function BusinessDashboard({ category }: { category: string }) {
  const [kpi, setKpi] = useState<any>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    getBusinessDashboard().then(setKpi).catch(() => {});
    getMyOffers().then(setOffers).catch(e => setError(e.message));
    getBusinessReservations().then(setReservations).catch(() => {});
  };
  useEffect(load, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      await createOffer({
        title: form.title, description: form.description || undefined, category,
        item_type: form.item_type, original_price: Number(form.original_price),
        discounted_price: Number(form.discounted_price), items_left: Number(form.items_left),
        pickup_time: form.pickup_time, valid_days: Number(form.valid_days),
      });
      setForm({ ...EMPTY }); setShowForm(false); load();
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  }

  const act = async (fn: () => Promise<unknown>) => { try { await fn(); load(); } catch (e: any) { setError(e.message); } };
  const input = 'w-full border border-medina/15 rounded-xl px-3 py-2.5 text-sm bg-jasmin focus:outline-none focus:border-olive';

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <h1 className="text-3xl font-bold text-medina">Tableau de bord</h1>
      {error && <p className="text-tunis-red text-sm">{error}</p>}

      {kpi && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            ['Offres actives', kpi.active_offers],
            ['À retirer', kpi.pending_reservations],
            ['Articles sauvés', kpi.items_saved],
            ['Revenus (TND)', Number(kpi.revenue).toFixed(2)],
          ].map(([l, v]) => (
            <div key={l as string} className="bg-jasmin rounded-2xl p-4 border border-medina/5">
              <p className="text-xs text-medina/60">{l}</p>
              <p className="text-2xl font-bold text-olive">{v}</p>
            </div>
          ))}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-medina">Mes offres</h2>
          <button onClick={() => setShowForm(s => !s)} className="flex items-center gap-2 bg-olive text-jasmin px-4 py-2 rounded-xl text-sm font-bold">
            <Plus className="w-4 h-4" /> Nouvelle offre
          </button>
        </div>

        {showForm && (
          <form onSubmit={submit} className="bg-jasmin rounded-2xl p-5 border border-medina/5 grid sm:grid-cols-2 gap-3">
            <input className={`${input} sm:col-span-2`} placeholder="Titre (ex. Panier viennoiseries)" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={120} />
            <textarea className={`${input} sm:col-span-2`} placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} />
            <select className={input} value={form.item_type} onChange={e => setForm({ ...form, item_type: e.target.value })}>
              <option value="Specific Product">Produit spécifique</option>
              <option value="Surprise Box">Boîte surprise</option>
            </select>
            <select className={input} value={form.pickup_time} onChange={e => setForm({ ...form, pickup_time: e.target.value })}>
              {PICKUPS.map(p => <option key={p}>{p}</option>)}
            </select>
            <input className={input} type="number" step="0.1" min="0" placeholder="Prix original (TND)" value={form.original_price} onChange={e => setForm({ ...form, original_price: e.target.value })} required />
            <input className={input} type="number" step="0.1" min="0" placeholder="Prix réduit (TND)" value={form.discounted_price} onChange={e => setForm({ ...form, discounted_price: e.target.value })} required />
            <input className={input} type="number" min="1" placeholder="Quantité disponible" value={form.items_left} onChange={e => setForm({ ...form, items_left: e.target.value })} required />
            <input className={input} type="number" min="1" max="14" placeholder="Valable (jours)" value={form.valid_days} onChange={e => setForm({ ...form, valid_days: e.target.value })} />
            <button disabled={saving} className="sm:col-span-2 bg-tunis-red text-jasmin py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-60">
              {saving && <Loader className="w-4 h-4 animate-spin" />} Publier l'offre
            </button>
          </form>
        )}

        <div className="space-y-3">
          {offers.length === 0 && <p className="text-medina/60 text-sm">Aucune offre pour le moment.</p>}
          {offers.map(o => (
            <div key={o.id} className={`bg-jasmin rounded-2xl p-3 flex gap-3 items-center border border-medina/5 ${o.sold_out ? 'opacity-60' : ''}`}>
              <img src={getOfferImage(o.image_url)} alt="" className="w-16 h-16 rounded-xl object-cover" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-medina truncate flex items-center gap-1.5">
                  {o.item_type === 'Surprise Box' ? <Gift className="w-4 h-4 text-tunis-red" /> : <Package className="w-4 h-4 text-olive" />}{o.title}
                </p>
                <p className="text-sm text-medina/70">
                  <s>{Number(o.original_price).toFixed(2)}</s> → <b>{Number(o.discounted_price).toFixed(2)} TND</b> · {o.items_left} restant(s)
                </p>
              </div>
              <button title={o.sold_out ? 'Remettre en ligne' : 'Marquer épuisé'} onClick={() => act(() => updateOffer(o.id, { sold_out: !o.sold_out }))}
                      className="p-2 rounded-lg hover:bg-medina/5 text-medina/60">{o.sold_out ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}</button>
              <button title="Supprimer" onClick={() => window.confirm('Supprimer cette offre ?') && act(() => deleteOffer(o.id))}
                      className="p-2 rounded-lg hover:bg-tunis-red/10 text-tunis-red"><Trash2 className="w-5 h-5" /></button>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-medina">Réservations reçues</h2>
        {reservations.length === 0 && <p className="text-medina/60 text-sm">Aucune réservation.</p>}
        {reservations.map(r => (
          <div key={r.id} className="bg-jasmin rounded-2xl p-4 border border-medina/5 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <p className="font-bold text-medina">{r.title} <span className="text-medina/60 font-normal">× {r.quantity}</span></p>
              <p className="text-sm text-medina/70">{r.client_name || 'Client'} · code <b className="tracking-widest text-tunis-red">{r.reservation_code}</b></p>
            </div>
            {r.status === 'pending' ? (
              <div className="flex gap-2">
                <button onClick={() => act(() => updateReservationStatus(r.id, 'completed'))} className="flex items-center gap-1 bg-olive text-jasmin px-3 py-1.5 rounded-lg text-sm font-bold"><Check className="w-4 h-4" /> Retiré</button>
                <button onClick={() => act(() => updateReservationStatus(r.id, 'cancelled'))} className="flex items-center gap-1 border border-medina/20 px-3 py-1.5 rounded-lg text-sm"><X className="w-4 h-4" /> Annuler</button>
              </div>
            ) : (
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${r.status === 'completed' ? 'bg-olive/15 text-olive' : 'bg-medina/10 text-medina/60'}`}>
                {r.status === 'completed' ? 'Retirée' : 'Annulée'}
              </span>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}

import { useState } from 'react';
import { X, Loader } from 'lucide-react';
import { login, register } from '../api';

const CITIES = ['Tunis', 'Ariana', 'Ben Arous', 'Nabeul', 'Sousse', 'Monastir', 'Sfax', 'Bizerte'];
const TYPES = ['Restaurant', 'Pâtisserie', 'Boulangerie', 'Hotel', 'Café', 'Fast-food', 'Traiteur', 'Supermarché',
  'Épicerie', 'Poulet & Rôtisserie', 'Poissonnerie', 'Autre'];

interface Props { onClose: () => void; onDone: (user: any) => void; }

export default function Auth({ onClose, onDone }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'customer' | 'business'>('customer');
  const [f, setF] = useState({ phone: '', password: '', name: '', business_name: '', business_type: 'Restaurant', city: 'Tunis', address: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setF(p => ({ ...p, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const data = mode === 'login'
        ? await login(f.phone, f.password)
        : await register({ phone: f.phone, password: f.password, role, name: f.name || undefined,
            ...(role === 'business' ? { business_name: f.business_name, business_type: f.business_type, city: f.city, address: f.address } : {}) });
      onDone(data.user);
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  }

  const input = 'w-full border border-medina/15 rounded-xl px-4 py-3 text-sm bg-jasmin focus:outline-none focus:border-olive';

  return (
    <div className="fixed inset-0 z-50 bg-medina/60 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={e => e.stopPropagation()}
            className="bg-jasmin rounded-3xl p-6 w-full max-w-md max-h-[92vh] overflow-y-auto space-y-4 relative">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-medina/50"><X className="w-5 h-5" /></button>
        <h2 className="text-2xl font-bold text-medina">{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h2>

        {mode === 'register' && (
          <div className="grid grid-cols-2 gap-2">
            {(['customer', 'business'] as const).map(r => (
              <button type="button" key={r} onClick={() => setRole(r)}
                className={`py-2.5 rounded-xl text-sm font-bold border ${role === r ? 'bg-olive text-jasmin border-olive' : 'border-medina/15 text-medina/70'}`}>
                {r === 'customer' ? 'Client' : 'Commerçant'}
              </button>
            ))}
          </div>
        )}

        <input className={input} placeholder="Téléphone (ex. 55 000 000)" inputMode="tel" value={f.phone} onChange={e => set('phone', e.target.value)} required />
        <input className={input} type="password" placeholder="Mot de passe" value={f.password} onChange={e => set('password', e.target.value)} required />

        {mode === 'register' && (
          <>
            <input className={input} placeholder="Votre nom" value={f.name} onChange={e => set('name', e.target.value)} />
            {role === 'business' && (
              <>
                <input className={input} placeholder="Nom du commerce" value={f.business_name} onChange={e => set('business_name', e.target.value)} required />
                <select className={input} value={f.business_type} onChange={e => set('business_type', e.target.value)}>
                  {TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
                <select className={input} value={f.city} onChange={e => set('city', e.target.value)}>
                  {CITIES.map(c => <option key={c}>{c}</option>)}
                </select>
                <input className={input} placeholder="Adresse" value={f.address} onChange={e => set('address', e.target.value)} required />
              </>
            )}
          </>
        )}

        {error && <p className="text-sm text-tunis-red font-medium">{error}</p>}
        <button disabled={loading} className="w-full bg-tunis-red text-jasmin py-3 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-60">
          {loading && <Loader className="w-4 h-4 animate-spin" />} {mode === 'login' ? 'Se connecter' : 'S\'inscrire'}
        </button>
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
                className="w-full text-sm text-medina/60 underline">
          {mode === 'login' ? 'Pas de compte ? Créer un compte' : 'Déjà inscrit ? Se connecter'}
        </button>
        {mode === 'login' && (
          <p className="text-xs text-medina/50 text-center">
            Démo : client <b>20100001</b> · commerçant <b>20200001</b> · mot de passe <b>demo1234</b>
          </p>
        )}
      </form>
    </div>
  );
}

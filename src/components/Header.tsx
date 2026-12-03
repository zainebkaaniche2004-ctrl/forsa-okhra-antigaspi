import { Leaf, LogOut, LogIn } from 'lucide-react';

export type View = 'discover' | 'partners' | 'my-reservations' | 'business-dashboard' | 'business-public';

interface Props {
  view: View;
  role: 'customer' | 'business' | null;
  userLabel?: string;
  onNavigate: (v: View) => void;
  onLogin: () => void;
  onLogout: () => void;
}

export default function Header({ view, role, userLabel, onNavigate, onLogin, onLogout }: Props) {
  const tabs: { id: View; label: string }[] =
    role === 'business'
      ? [{ id: 'business-dashboard', label: 'Mon commerce' }, { id: 'discover', label: 'Voir les offres' }]
      : [{ id: 'discover', label: 'Offres' }, { id: 'partners', label: 'Partenaires' },
         ...(role === 'customer' ? [{ id: 'my-reservations' as View, label: 'Mes réservations' }] : [])];

  return (
    <header className="sticky top-0 z-40 bg-jasmin/90 backdrop-blur border-b border-medina/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
        <button onClick={() => onNavigate(role === 'business' ? 'business-dashboard' : 'discover')}
                className="flex items-center gap-2 font-display font-bold text-xl text-tunis-red shrink-0">
          <Leaf className="w-6 h-6 text-olive" /> Forsa Okhra
        </button>
        <nav className="flex gap-1 overflow-x-auto hide-scrollbar">
          {tabs.map(t => (
            <button key={t.id} onClick={() => onNavigate(t.id)}
              className={`px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                view === t.id ? 'bg-tunis-red text-jasmin' : 'text-medina/70 hover:bg-medina/5'}`}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {role ? (
            <>
              <span className="hidden sm:block text-sm text-medina/70 max-w-[160px] truncate">{userLabel}</span>
              <button onClick={onLogout} title="Se déconnecter"
                      className="p-2 rounded-xl text-medina/70 hover:bg-medina/5"><LogOut className="w-5 h-5" /></button>
            </>
          ) : (
            <button onClick={onLogin}
                    className="flex items-center gap-2 bg-olive text-jasmin px-4 py-2 rounded-xl text-sm font-bold">
              <LogIn className="w-4 h-4" /> Connexion
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

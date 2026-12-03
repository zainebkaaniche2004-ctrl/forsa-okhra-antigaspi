import { useState, useRef, useEffect } from 'react';
import { Search, MapPin, ChevronDown, Leaf } from 'lucide-react';

const TUNISIAN_CITIES = [
  "Ariana", "Béja", "Ben Arous", "Bizerte", "Gabès", "Gafsa",
  "Jendouba", "Kairouan", "Kasserine", "Kébili", "Le Kef",
  "Mahdia", "La Manouba", "Médenine", "Monastir", "Nabeul",
  "Sfax", "Sidi Bouzid", "Siliana", "Sousse", "Tataouine",
  "Tozeur", "Tunis", "Zaghouan"
];

interface HeroProps {
  selectedCity: string;
  onCityChange: (city: string) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

export default function Hero({ selectedCity, onCityChange, searchQuery = '', onSearchChange }: HeroProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredCities = TUNISIAN_CITIES.filter(city =>
    city.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (city: string) => {
    onCityChange(city);
    setIsOpen(false);
    setSearch('');
  };

  return (
    <div className="relative bg-olive overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1541518763669-27fef04b14ea?q=80&w=1600&auto=format&fit=crop"
          alt="Tunisian Spices and Food"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-medina/92 via-medina/75 to-medina/30" />
      </div>

      <div className="relative w-full px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-20">

        {/* Logo mark */}
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 bg-tunis-red rounded-full flex items-center justify-center shadow-md">
            <Leaf className="text-jasmin" style={{ width: 16, height: 16 }} />
          </div>
          <span className="font-display font-bold text-jasmin text-base tracking-tight opacity-90">Forsa Okhra</span>
        </div>

        {/* Headline */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-jasmin leading-tight mb-3 max-w-xl">
          Sauvez de délicieux repas,{' '}
          <span className="text-saffron">sauvez la planète.</span>
        </h1>
        <p className="text-jasmin/75 text-sm sm:text-base mb-7 max-w-md">
          Offres de restaurants, boulangeries et épiceries à prix réduit.
        </p>

        {/* Unified search bar */}
        <div className="flex flex-col sm:flex-row gap-2 max-w-2xl">

          {/* City selector */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="flex items-center gap-2 bg-jasmin rounded-xl px-4 py-3 shadow-md text-left w-full sm:w-44 hover:bg-white transition-colors"
            >
              <MapPin className="text-tunis-red flex-shrink-0" style={{ width: 16, height: 16 }} />
              <span className={`flex-1 font-medium text-sm truncate ${selectedCity ? 'text-medina' : 'text-medina/40'}`}>
                {selectedCity || 'Ville...'}
              </span>
              <ChevronDown className={`text-medina/40 flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} style={{ width: 14, height: 14 }} />
            </button>

            {isOpen && (
              <div className="absolute top-full left-0 mt-2 w-64 bg-jasmin rounded-2xl shadow-2xl border border-medina/10 overflow-hidden z-[999]">
                <div className="p-3 border-b border-medina/8">
                  <div className="flex items-center bg-sand rounded-xl px-3 py-2 gap-2">
                    <Search className="text-medina/40 flex-shrink-0" style={{ width: 14, height: 14 }} />
                    <input
                      type="text"
                      placeholder="Rechercher une ville..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="bg-transparent text-sm text-medina placeholder-medina/40 focus:outline-none w-full"
                      autoFocus
                    />
                  </div>
                </div>
                <div className="overflow-y-auto max-h-52 py-2">
                  {filteredCities.length > 0 ? (
                    filteredCities.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => handleSelect(city)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors ${
                          selectedCity === city
                            ? 'bg-tunis-red/8 text-tunis-red font-semibold'
                            : 'text-medina hover:bg-sand'
                        }`}
                      >
                        <MapPin className={`flex-shrink-0 ${selectedCity === city ? 'text-tunis-red' : 'text-medina/30'}`} style={{ width: 13, height: 13 }} />
                        {city}
                        {selectedCity === city && <span className="ml-auto w-2 h-2 rounded-full bg-tunis-red" />}
                      </button>
                    ))
                  ) : (
                    <p className="text-center text-sm text-medina/40 py-6">Aucune ville trouvée</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Text search */}
          {onSearchChange && (
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-medina/40" style={{ width: 16, height: 16 }} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => onSearchChange(e.target.value)}
                placeholder="Rechercher un produit, un restaurant..."
                className="w-full pl-10 pr-4 py-3 bg-jasmin rounded-xl shadow-md text-sm text-medina placeholder:text-medina/40 focus:outline-none focus:ring-2 focus:ring-tunis-red/30 transition-all"
              />
            </div>
          )}
        </div>

        {/* Quick stats */}
        <div className="flex gap-4 mt-6">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-saffron" />
            <span className="text-jasmin/65 text-xs font-medium">Bons plans</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-saffron" />
            <span className="text-jasmin/65 text-xs font-medium">Jusqu'à -70%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-saffron" />
            <span className="text-jasmin/65 text-xs font-medium">Tunisie</span>
          </div>
        </div>
      </div>
    </div>
  );
}

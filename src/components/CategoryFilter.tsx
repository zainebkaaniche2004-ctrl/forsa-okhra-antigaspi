import { ReactNode } from 'react';
import { Category } from '../data/mockData';
import { Utensils, CakeSlice, Croissant, ShoppingBasket, LayoutGrid, Coffee, Pizza, ChefHat, Store, Apple, Beef, Fish, MoreHorizontal, Building2, Drumstick } from 'lucide-react';

interface CategoryFilterProps {
  selectedCategory: Category;
  onSelectCategory: (category: Category) => void;
}

const categories: { name: Category; icon: ReactNode; label: string }[] = [
  { name: 'All', icon: <LayoutGrid className="w-5 h-5" />, label: 'Tout' },
  { name: 'Restaurant', icon: <Utensils className="w-5 h-5" />, label: 'Restaurant' },
  { name: 'Boulangerie', icon: <Croissant className="w-5 h-5" />, label: 'Boulangerie' },
  { name: 'Pâtisserie', icon: <CakeSlice className="w-5 h-5" />, label: 'Pâtisserie' },
  { name: 'Café', icon: <Coffee className="w-5 h-5" />, label: 'Café' },
  { name: 'Fast-food', icon: <Pizza className="w-5 h-5" />, label: 'Fast-food' },
  { name: 'Hotel', icon: <Building2 className="w-5 h-5" />, label: 'Hôtel' },
  { name: 'Traiteur', icon: <ChefHat className="w-5 h-5" />, label: 'Traiteur' },
  { name: 'Supermarché', icon: <Store className="w-5 h-5" />, label: 'Supermarché' },
  { name: 'Épicerie', icon: <ShoppingBasket className="w-5 h-5" />, label: 'Épicerie' },
  { name: 'Fruits & Légumes', icon: <Apple className="w-5 h-5" />, label: 'Fruits & Légumes' },
  { name: 'Boucherie', icon: <Beef className="w-5 h-5" />, label: 'Boucherie' },
  { name: 'Poulet & Rôtisserie', icon: <Drumstick className="w-5 h-5" />, label: 'Poulet & Rôtisserie' },
  { name: 'Poissonnerie', icon: <Fish className="w-5 h-5" />, label: 'Poissonnerie' },
  { name: 'Autre', icon: <MoreHorizontal className="w-5 h-5" />, label: 'Autre' },
];

export default function CategoryFilter({ selectedCategory, onSelectCategory }: CategoryFilterProps) {
  return (
    <div className="pt-3 pb-2">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                onClick={() => onSelectCategory(cat.name)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap flex-shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5 ${
                  isSelected
                    ? 'bg-tunis-red text-jasmin shadow-sm shadow-tunis-red/20'
                    : 'bg-jasmin text-medina/65 hover:text-medina border border-medina/10 hover:border-medina/20'
                }`}
              >
                <span className={isSelected ? '' : 'opacity-60'}>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import {
  Check,
  Clock,
  Flame,
  Minus,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { MenuCategory, MenuItem } from '../../types/gastrobar';

interface MenuModuleViewProps {
  activeCategory: MenuCategory;
  items: MenuItem[];
  currency: string;
  onSelectCategory: (cat: MenuCategory) => void;
  onToggleAvailability: (id: string) => void;
  onUpdatePrice: (id: string, delta: number) => void;
  onDeleteItem: (id: string) => void;
  onOpenNewDish: (defaultCategory: MenuCategory) => void;
}

export const MenuModuleView: React.FC<MenuModuleViewProps> = ({
  activeCategory,
  items,
  currency,
  onSelectCategory,
  onToggleAvailability,
  onUpdatePrice,
  onDeleteItem,
  onOpenNewDish,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'soldout'>('all');

  const categoryItems = items.filter((item) => item.category === activeCategory);

  const filteredItems = categoryItems.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      availabilityFilter === 'all'
        ? true
        : availabilityFilter === 'available'
        ? item.available
        : !item.available;
    return matchesSearch && matchesStatus;
  });

  const availableCount = categoryItems.filter((i) => i.available).length;
  const totalSold = categoryItems.reduce((acc, i) => acc + i.soldToday, 0);

  return (
    <div className="space-y-6">
      {/* Header & Category Navigation Tabs */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-zinc-900">
              {activeCategory}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {availableCount} disponibles de {categoryItems.length} productos
              <span className="mx-1.5 text-zinc-300">·</span>
              <span className="font-mono tabular-nums">{totalSold}</span> vendidos hoy
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenNewDish(activeCategory)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Agregar Producto</span>
          </button>
        </div>

        {/* Category Switcher Buttons */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4">
          {Object.values(MenuCategory).map((category) => {
            const isSelected = category === activeCategory;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Search & Availability Filter Bar */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre o ingrediente..."
              className="w-full rounded-lg border border-zinc-300 bg-zinc-50 py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setAvailabilityFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                availabilityFilter === 'all'
                  ? 'bg-white text-orange-700 font-semibold shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setAvailabilityFilter('available')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                availabilityFilter === 'available'
                  ? 'bg-white text-orange-700 font-semibold shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Disponibles
            </button>
            <button
              type="button"
              onClick={() => setAvailabilityFilter('soldout')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                availabilityFilter === 'soldout'
                  ? 'bg-white text-red-700 font-semibold shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Agotados
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
          <Flame className="mx-auto h-9 w-9 text-orange-500" />
          <h3 className="mt-3 font-display text-base font-bold text-zinc-900">
            No se encontraron productos
          </h3>
          <p className="mt-1 text-sm text-zinc-500">
            Prueba limpiando el filtro de búsqueda o agrega un nuevo producto a {activeCategory}.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {searchQuery || availabilityFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setAvailabilityFilter('all');
                }}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
              >
                Limpiar Filtros
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onOpenNewDish(activeCategory)}
              className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              Agregar Producto
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors ${
                item.available ? 'border-zinc-200' : 'border-red-200 bg-zinc-50/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-zinc-900">
                      {item.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-orange-600" />
                        <span className="font-mono tabular-nums">{item.prepMinutes} min</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.soldToday} pedidos hoy</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          item.available ? 'text-orange-700' : 'text-red-700'
                        }`}
                      >
                        {item.available ? 'Disponible' : 'Agotado'}
                      </span>
                    </div>
                  </div>

                  <div className="font-mono text-lg font-bold tabular-nums text-orange-700 shrink-0">
                    {currency}{item.price.toFixed(2)}
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-4">
                {/* Price Stepper Buttons */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-zinc-500 mr-1">Precio:</span>
                  <button
                    type="button"
                    aria-label={`Disminuir precio de ${item.name}`}
                    onClick={() => onUpdatePrice(item.id, -0.5)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Aumentar precio de ${item.name}`}
                    onClick={() => onUpdatePrice(item.id, 0.5)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleAvailability(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      item.available
                        ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                        : 'bg-orange-600 text-white hover:bg-orange-700'
                    }`}
                  >
                    {item.available ? (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Marcar Agotado</span>
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Habilitar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label={`Eliminar ${item.name}`}
                    onClick={() => onDeleteItem(item.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

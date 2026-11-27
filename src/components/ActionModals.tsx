import React, { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import {
  DiningTable,
  MenuCategory,
  MenuItem,
  OrderItem,
  Reservation,
} from '../types/gastrobar';

interface NewOrderModalProps {
  isOpen: boolean;
  defaultTableNumber?: number;
  tables: DiningTable[];
  menuItems: MenuItem[];
  currency: string;
  onClose: () => void;
  onCreateOrder: (tableNumber: number, waiter: string, items: OrderItem[]) => void;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  isOpen,
  defaultTableNumber,
  tables,
  menuItems,
  currency,
  onClose,
  onCreateOrder,
}) => {
  const [tableNumber, setTableNumber] = useState<number>(
    defaultTableNumber ?? tables[0]?.number ?? 1
  );
  const [waiter, setWaiter] = useState('Carlos Méndez');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const availableDishes = menuItems.filter((m) => m.available);

  const selectedItems: OrderItem[] = availableDishes
    .filter((d) => (quantities[d.id] || 0) > 0)
    .map((d) => ({
      menuItemId: d.id,
      name: d.name,
      quantity: quantities[d.id],
      unitPrice: d.price,
      notes: notes.trim() || undefined,
    }));

  const total = selectedItems.reduce(
    (acc, item) => acc + item.quantity * item.unitPrice,
    0
  );

  const handleQty = (id: string, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) return;
    onCreateOrder(tableNumber, waiter, selectedItems);
    setQuantities({});
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 bg-orange-600 px-5 py-4 text-white">
          <h3 className="font-display text-lg font-bold">Nueva Comanda a Cocina</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="rounded-lg p-1.5 text-orange-100 hover:bg-orange-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="grid grid-cols-1 gap-3 border-b border-zinc-200 bg-zinc-50 px-5 py-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Mesa</label>
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.number}>
                    Mesa {t.number} ({t.zone} · {t.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Mesero Asignado</label>
              <select
                value={waiter}
                onChange={(e) => setWaiter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              >
                <option value="Carlos Méndez">Carlos Méndez</option>
                <option value="Lucía Paredes">Lucía Paredes</option>
                <option value="Mateo Silva">Mateo Silva</option>
                <option value="Valeria Cruz">Valeria Cruz</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 px-5 py-2">
            {availableDishes.map((dish) => {
              const qty = quantities[dish.id] || 0;
              return (
                <div
                  key={dish.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-zinc-900">{dish.name}</div>
                    <div className="text-xs text-zinc-500">
                      {dish.category} ·{' '}
                      <span className="font-mono font-semibold text-orange-700">
                        {currency}{dish.price.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQty(dish.id, -1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-mono text-sm font-bold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQty(dish.id, 1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white hover:bg-orange-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-zinc-200 bg-zinc-50 px-5 py-4 space-y-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Indicaciones para parrilla o barra (opcional, ej. término medio, sin picante)"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-xs text-zinc-500">Total Comanda:</span>
                <span className="ml-2 font-mono text-lg font-bold tabular-nums text-zinc-900">
                  {currency}{total.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={selectedItems.length === 0}
                  className="rounded-lg bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40"
                >
                  Enviar a Cocina
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface NewDishModalProps {
  isOpen: boolean;
  defaultCategory: MenuCategory;
  currency: string;
  onClose: () => void;
  onCreateDish: (dish: Omit<MenuItem, 'id' | 'soldToday'>) => void;
}

export const NewDishModal: React.FC<NewDishModalProps> = ({
  isOpen,
  defaultCategory,
  currency,
  onClose,
  onCreateDish,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>(defaultCategory);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('18.00');
  const [prepMinutes, setPrepMinutes] = useState('15');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateDish({
      name: name.trim(),
      category,
      description:
        description.trim() || 'Preparado al momento con ingredientes seleccionados de la casa.',
      price: Math.max(1, Number(price) || 10),
      prepMinutes: Math.max(1, Number(prepMinutes) || 10),
      available: true,
    });
    setName('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between bg-orange-600 px-5 py-4 text-white">
          <h3 className="font-display text-lg font-bold">Agregar Producto a la Carta</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="rounded-lg p-1.5 text-orange-100 hover:bg-orange-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="block text-xs font-semibold text-zinc-700">
              Nombre del Plato o Bebida
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Lomo Fino al Carbón"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MenuCategory)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              {Object.values(MenuCategory).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                Precio ({currency})
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                Tiempo Prep. (min)
              </label>
              <input
                type="number"
                min="1"
                required
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700">Descripción</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Guarniciones, corte o ingredientes principales..."
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Guardar en Carta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface NewReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateReservation: (res: Omit<Reservation, 'id' | 'status'>) => void;
}

export const NewReservationModal: React.FC<NewReservationModalProps> = ({
  isOpen,
  onClose,
  onCreateReservation,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState('4');
  const [date, setDate] = useState('Hoy');
  const [time, setTime] = useState('21:00');
  const [zone, setZone] = useState<Reservation['zone']>('Salón Principal');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    onCreateReservation({
      customerName: customerName.trim(),
      phone: phone.trim() || '+51 900 000 000',
      guests: Math.max(1, Number(guests) || 2),
      date,
      time,
      zone,
      notes: notes.trim() || undefined,
    });
    setCustomerName('');
    setPhone('');
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between bg-red-700 px-5 py-4 text-white">
          <h3 className="font-display text-lg font-bold">Registrar Nueva Reserva</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="rounded-lg p-1.5 text-red-100 hover:bg-red-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                Nombre del Cliente
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. Sofía Mendoza"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Teléfono</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+51 987 654 321"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Personas</label>
              <input
                type="number"
                min="1"
                max="20"
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Día</label>
              <select
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              >
                <option value="Hoy">Hoy</option>
                <option value="Mañana">Mañana</option>
                <option value="Viernes">Viernes</option>
                <option value="Sábado">Sábado</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700">Hora</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700">Zona Preferida</label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value as Reservation['zone'])}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="Salón Principal">Salón Principal</option>
              <option value="Terraza">Terraza</option>
              <option value="Barra">Barra</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700">Notas (opcional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Cumpleaños, silla para bebé..."
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Confirmar Reserva
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

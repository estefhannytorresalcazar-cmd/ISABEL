import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Minus,
  PackagePlus,
  Phone,
  Plus,
  Search,
  Truck,
} from 'lucide-react';
import { InventoryItem, Supplier } from '../../types/gastrobar';

interface InventarioViewProps {
  subView: 'inventario-stock' | 'inventario-proveedores';
  inventory: InventoryItem[];
  suppliers: Supplier[];
  currency: string;
  onAdjustStock: (itemId: string, delta: number) => void;
  onAddInventoryItem: (item: Omit<InventoryItem, 'id' | 'lastUpdated'>) => void;
  onRegisterSupplierOrder: (supplierId: string) => void;
  onAddSupplier: (supplier: Omit<Supplier, 'id' | 'lastOrderDate'>) => void;
}

export const InventarioView: React.FC<InventarioViewProps> = ({
  subView,
  inventory,
  suppliers,
  currency,
  onAdjustStock,
  onAddInventoryItem,
  onRegisterSupplierOrder,
  onAddSupplier,
}) => {
  const [search, setSearch] = useState('');
  const [onlyCritical, setOnlyCritical] = useState(false);
  const [showAddStockForm, setShowAddStockForm] = useState(false);
  const [showAddSupplierForm, setShowAddSupplierForm] = useState(false);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  // Add stock form state
  const [newItemName, setNewItemName] = useState('');
  const [newItemCat, setNewItemCat] =
    useState<InventoryItem['category']>('Carnes y Parrilla');
  const [newItemUnit, setNewItemUnit] = useState('kg');
  const [newItemStock, setNewItemStock] = useState('10');
  const [newItemMin, setNewItemMin] = useState('5');
  const [newItemCost, setNewItemCost] = useState('12.00');

  // Add supplier form state
  const [supName, setSupName] = useState('');
  const [supSpecialty, setSupSpecialty] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supDays, setSupDays] = useState('Lunes y Jueves');

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    onAddInventoryItem({
      name: newItemName.trim(),
      category: newItemCat,
      unit: newItemUnit.trim() || 'u',
      stock: Math.max(0, Number(newItemStock) || 0),
      minStock: Math.max(1, Number(newItemMin) || 1),
      unitCost: Math.max(0, Number(newItemCost) || 0),
    });
    setNewItemName('');
    setShowAddStockForm(false);
  };

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim() || !supContact.trim()) return;
    onAddSupplier({
      name: supName.trim(),
      specialty: supSpecialty.trim() || 'Insumos generales',
      contactPerson: supContact.trim(),
      phone: supPhone.trim() || '+51 900 000 000',
      email: supEmail.trim() || 'contacto@proveedor.pe',
      deliveryDays: supDays.trim() || 'A coordinar',
    });
    setSupName('');
    setSupSpecialty('');
    setSupContact('');
    setSupPhone('');
    setSupEmail('');
    setShowAddSupplierForm(false);
  };

  if (subView === 'inventario-stock') {
    const filtered = inventory.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase());
      const matchesCritical = onlyCritical ? item.stock <= item.minStock : true;
      return matchesSearch && matchesCritical;
    });

    const criticalCount = inventory.filter((i) => i.stock <= i.minStock).length;

    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-zinc-900">
                Stock de Insumos y Parrilla
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                {inventory.length} insumos registrados
                <span className="mx-1.5 text-zinc-300">·</span>
                <span className={criticalCount > 0 ? 'font-semibold text-red-700' : 'text-zinc-600'}>
                  {criticalCount} en nivel crítico
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddStockForm((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 whitespace-nowrap shrink-0"
            >
              <PackagePlus className="h-4 w-4" />
              <span>{showAddStockForm ? 'Cerrar Formulario' : 'Nuevo Insumo'}</span>
            </button>
          </div>

          {showAddStockForm && (
            <form
              onSubmit={handleCreateItem}
              className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-orange-200 bg-orange-50/40 p-4 sm:grid-cols-2 lg:grid-cols-6"
            >
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700">
                  Nombre del Insumo
                </label>
                <input
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Ej. Entraña Fina Angus"
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700">Categoría</label>
                <select
                  value={newItemCat}
                  onChange={(e) => setNewItemCat(e.target.value as InventoryItem['category'])}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                >
                  <option value="Carnes y Parrilla">Carnes y Parrilla</option>
                  <option value="Verduras y Guarniciones">Verduras y Guarniciones</option>
                  <option value="Barra y Licores">Barra y Licores</option>
                  <option value="Carbón e Insumos">Carbón e Insumos</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700">Stock / Unidad</label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="number"
                    min="0"
                    value={newItemStock}
                    onChange={(e) => setNewItemStock(e.target.value)}
                    className="w-20 rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(e.target.value)}
                    placeholder="kg"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Mínimo / Costo ({currency})
                </label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="number"
                    min="1"
                    value={newItemMin}
                    onChange={(e) => setNewItemMin(e.target.value)}
                    className="w-16 rounded-lg border border-zinc-300 bg-white px-2 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newItemCost}
                    onChange={(e) => setNewItemCost(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                >
                  Guardar Insumo
                </button>
              </div>
            </form>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar insumo o categoría..."
                className="w-full rounded-lg border border-zinc-300 bg-zinc-50 py-2 pl-9 pr-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setOnlyCritical(false)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  !onlyCritical
                    ? 'bg-white text-orange-700 font-semibold shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setOnlyCritical(true)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  onlyCritical
                    ? 'bg-white text-red-700 font-semibold shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Solo Críticos ({criticalCount})
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <tr>
                  <th className="px-5 py-3.5">Insumo</th>
                  <th className="px-4 py-3.5">Categoría</th>
                  <th className="px-4 py-3.5 text-right">Stock Actual</th>
                  <th className="px-4 py-3.5 text-right">Mínimo</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-5 py-3.5 text-right">Ajuste Rápido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((item) => {
                  const isCritical = item.stock <= item.minStock;
                  return (
                    <tr key={item.id} className="hover:bg-zinc-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-zinc-900">{item.name}</div>
                        <div className="text-xs text-zinc-500">
                          Costo unit.:{' '}
                          <span className="font-mono tabular-nums">
                            {currency}{item.unitCost.toFixed(2)}
                          </span>
                          <span className="mx-1.5 text-zinc-300">·</span>
                          {item.lastUpdated}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-zinc-600 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-zinc-900 whitespace-nowrap">
                        {item.stock} {item.unit}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-zinc-500 whitespace-nowrap">
                        {item.minStock} {item.unit}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isCritical ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>Crítico</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700">
                            <CheckCircle2 className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                            <span>Óptimo</span>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Restar 1 a ${item.name}`}
                            onClick={() => onAdjustStock(item.id, -1)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Sumar 1 a ${item.name}`}
                            onClick={() => onAdjustStock(item.id, 1)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdjustStock(item.id, 10)}
                            className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                          >
                            +10 Reabastecer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Suppliers View
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-zinc-900">
              Directorio de Proveedores
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Contactos directos de carnes, carbón, cervecería y mercado mayorista.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddSupplierForm((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{showAddSupplierForm ? 'Cancelar' : 'Agregar Proveedor'}</span>
          </button>
        </div>

        {orderFeedback && (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-orange-200 bg-orange-50 px-4 py-2.5 text-xs font-medium text-orange-900">
            <span>{orderFeedback}</span>
            <button
              type="button"
              onClick={() => setOrderFeedback(null)}
              className="font-bold text-orange-700 hover:text-orange-900"
            >
              Cerrar
            </button>
          </div>
        )}

        {showAddSupplierForm && (
          <form
            onSubmit={handleCreateSupplier}
            className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-orange-200 bg-orange-50/40 p-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <input
              type="text"
              required
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="Razón social o nombre"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <input
              type="text"
              value={supSpecialty}
              onChange={(e) => setSupSpecialty(e.target.value)}
              placeholder="Especialidad (ej. Cortes madurados)"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <input
              type="text"
              required
              value={supContact}
              onChange={(e) => setSupContact(e.target.value)}
              placeholder="Persona de contacto"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <input
              type="text"
              value={supPhone}
              onChange={(e) => setSupPhone(e.target.value)}
              placeholder="Teléfono"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <input
              type="email"
              value={supEmail}
              onChange={(e) => setSupEmail(e.target.value)}
              placeholder="Correo electrónico"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={supDays}
                onChange={(e) => setSupDays(e.target.value)}
                placeholder="Días de reparto"
                className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 whitespace-nowrap"
              >
                Guardar
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {suppliers.map((sup) => (
          <div
            key={sup.id}
            className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-zinc-900">
                    {sup.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-orange-700">{sup.specialty}</p>
                </div>
                <Truck className="h-5 w-5 text-zinc-400 shrink-0" />
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-zinc-600">
                <div>
                  Contacto: <span className="font-semibold text-zinc-900">{sup.contactPerson}</span>
                  <span className="mx-1.5 text-zinc-300">·</span>
                  <span className="font-mono">{sup.phone}</span>
                </div>
                <div>Correo: {sup.email}</div>
                <div>
                  Reparto: <span className="font-medium text-zinc-800">{sup.deliveryDays}</span>
                  <span className="mx-1.5 text-zinc-300">·</span>
                  Último pedido: <span className="font-mono">{sup.lastOrderDate}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  onRegisterSupplierOrder(sup.id);
                  setOrderFeedback(`Pedido de reposición registrado con ${sup.name}.`);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
              >
                <Truck className="h-3.5 w-3.5" />
                <span>Solicitar Pedido</span>
              </button>
              <a
                href={`tel:${sup.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
              >
                <Phone className="h-3.5 w-3.5 text-red-700" />
                <span>Llamar</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

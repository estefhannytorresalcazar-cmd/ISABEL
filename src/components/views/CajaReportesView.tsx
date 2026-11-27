import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Plus,
  Receipt,
} from 'lucide-react';
import { CashMovement, MenuCategory, MenuItem } from '../../types/gastrobar';

interface CajaReportesViewProps {
  subView: 'caja-movimientos' | 'caja-reportes';
  movements: CashMovement[];
  menuItems: MenuItem[];
  currency: string;
  onAddMovement: (mov: Omit<CashMovement, 'id' | 'time'>) => void;
}

export const CajaReportesView: React.FC<CajaReportesViewProps> = ({
  subView,
  movements,
  menuItems,
  currency,
  onAddMovement,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<'Ingreso' | 'Egreso'>('Ingreso');
  const [concept, setConcept] = useState('');
  const [method, setMethod] = useState<CashMovement['method']>('Efectivo');
  const [amount, setAmount] = useState('');
  const [responsible, setResponsible] = useState('Valeria Cruz');
  const [filterType, setFilterType] = useState<'Todos' | 'Ingreso' | 'Egreso'>('Todos');
  const [corteMsg, setCorteMsg] = useState<string | null>(null);

  const totalIngresos = movements
    .filter((m) => m.type === 'Ingreso')
    .reduce((acc, m) => acc + m.amount, 0);

  const totalEgresos = movements
    .filter((m) => m.type === 'Egreso')
    .reduce((acc, m) => acc + m.amount, 0);

  const balanceNeto = totalIngresos - totalEgresos;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!concept.trim() || !numeric || numeric <= 0) return;
    onAddMovement({
      type,
      concept: concept.trim(),
      method,
      amount: numeric,
      responsible: responsible.trim() || 'Caja Principal',
    });
    setConcept('');
    setAmount('');
    setShowForm(false);
  };

  const handleExportCSV = () => {
    const rows = [
      ['Hora', 'Tipo', 'Concepto', 'Método', 'Responsable', 'Monto'],
      ...movements.map((m) => [
        m.time,
        m.type,
        `"${m.concept.replace(/"/g, '""')}"`,
        m.method,
        `"${m.responsible.replace(/"/g, '""')}"`,
        m.amount.toFixed(2),
      ]),
    ];
    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'palos-llanos-reporte-caja.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (subView === 'caja-movimientos') {
    const filtered =
      filterType === 'Todos' ? movements : movements.filter((m) => m.type === filterType);

    return (
      <div className="space-y-6">
        {/* Balance Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="text-xs font-medium text-zinc-500">Total Ingresos</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-orange-700">
              {currency}{totalIngresos.toFixed(2)}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="text-xs font-medium text-zinc-500">Total Egresos</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-700">
              {currency}{totalEgresos.toFixed(2)}
            </div>
          </div>
          <div className="rounded-xl border border-orange-300 bg-orange-600 p-5 text-white">
            <div className="text-xs font-medium text-orange-100">Balance Neto en Caja</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
              {currency}{balanceNeto.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Controls & Form */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 self-start">
              {(['Todos', 'Ingreso', 'Egreso'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filterType === t
                      ? 'bg-white text-orange-700 font-semibold shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCorteMsg(
                    `Corte parcial generado: Saldo neto ${currency}${balanceNeto.toFixed(2)} (${movements.length} operaciones).`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap"
              >
                <Receipt className="h-3.5 w-3.5 text-red-700" />
                <span>Corte Parcial</span>
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-orange-600" />
                <span>Exportar CSV</span>
              </button>

              <button
                type="button"
                onClick={() => setShowForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>{showForm ? 'Cerrar' : 'Registrar Movimiento'}</span>
              </button>
            </div>
          </div>

          {corteMsg && (
            <div className="mt-4 flex items-center justify-between rounded-lg border border-orange-200 bg-orange-50 px-4 py-2.5 text-xs font-medium text-orange-900">
              <span>{corteMsg}</span>
              <button
                type="button"
                onClick={() => setCorteMsg(null)}
                className="font-bold text-orange-700 hover:text-orange-900"
              >
                Cerrar
              </button>
            </div>
          )}

          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-orange-200 bg-orange-50/40 p-4 sm:grid-cols-2 lg:grid-cols-5"
            >
              <div>
                <label className="block text-xs font-semibold text-zinc-700">Tipo</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as 'Ingreso' | 'Egreso')}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                >
                  <option value="Ingreso">Ingreso</option>
                  <option value="Egreso">Egreso</option>
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700">Concepto</label>
                <input
                  type="text"
                  required
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  placeholder="Ej. Consumo Mesa 8 o compra de carbón"
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700">Método / Monto</label>
                <div className="mt-1 flex gap-1.5">
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as CashMovement['method'])}
                    className="w-28 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-xs focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Tarjeta">Tarjeta</option>
                    <option value="Transferencia">Transferencia</option>
                  </select>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-end gap-2">
                <input
                  type="text"
                  value={responsible}
                  onChange={(e) => setResponsible(e.target.value)}
                  placeholder="Responsable"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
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

        {/* Movements Table */}
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <tr>
                  <th className="px-5 py-3.5">Hora</th>
                  <th className="px-4 py-3.5">Tipo</th>
                  <th className="px-4 py-3.5">Concepto</th>
                  <th className="px-4 py-3.5">Método</th>
                  <th className="px-4 py-3.5">Responsable</th>
                  <th className="px-5 py-3.5 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-zinc-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-zinc-500 whitespace-nowrap">
                      {m.time}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {m.type === 'Ingreso' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700">
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                          <span>Ingreso</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          <span>Egreso</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-zinc-900">{m.concept}</td>
                    <td className="px-4 py-3.5 text-xs text-zinc-600 whitespace-nowrap">
                      {m.method}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-600 whitespace-nowrap">
                      {m.responsible}
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                        m.type === 'Ingreso' ? 'text-zinc-900' : 'text-red-700'
                      }`}
                    >
                      {m.type === 'Egreso' ? '-' : '+'}
                      {currency}{m.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Sales Summary Report View
  const categoryStats = Object.values(MenuCategory).map((cat) => {
    const catItems = menuItems.filter((i) => i.category === cat);
    const units = catItems.reduce((acc, i) => acc + i.soldToday, 0);
    const revenue = catItems.reduce((acc, i) => acc + i.soldToday * i.price, 0);
    return { category: cat, units, revenue };
  });

  const totalCategoryRevenue = categoryStats.reduce((acc, c) => acc + c.revenue, 0);
  const topDishes = [...menuItems].sort((a, b) => b.soldToday - a.soldToday).slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Resumen de Ventas por Categoría
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Rendimiento acumulado de platos, entradas, barra y promociones del día.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Descargar Reporte CSV</span>
        </button>
      </div>

      {/* Category Breakdown */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {categoryStats.map((stat) => {
          const share = totalCategoryRevenue > 0 ? (stat.revenue / totalCategoryRevenue) * 100 : 0;
          return (
            <div key={stat.category} className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-zinc-900">{stat.category}</h3>
                <span className="font-mono text-xs font-semibold tabular-nums text-orange-700">
                  {share.toFixed(1)}%
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold tabular-nums text-zinc-900">
                  {currency}{stat.revenue.toFixed(2)}
                </span>
                <span className="font-mono text-xs tabular-nums text-zinc-500">
                  {stat.units} unidades vendidas
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-red-600"
                  style={{ width: `${Math.min(100, share)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Top Selling Dishes Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-5 py-4">
          <h3 className="font-display text-base font-bold text-zinc-900">
            Productos Más Solicitados
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
              <tr>
                <th className="px-5 py-3">Producto</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3 text-right">Precio Unit.</th>
                <th className="px-4 py-3 text-right">Unidades</th>
                <th className="px-5 py-3 text-right">Facturación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {topDishes.map((dish) => (
                <tr key={dish.id} className="hover:bg-zinc-50/70">
                  <td className="px-5 py-3 font-semibold text-zinc-900">{dish.name}</td>
                  <td className="px-4 py-3 text-xs text-zinc-600 whitespace-nowrap">
                    {dish.category}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-zinc-700">
                    {currency}{dish.price.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-orange-700">
                    {dish.soldToday}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-bold tabular-nums text-zinc-900">
                    {currency}{(dish.soldToday * dish.price).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Flame,
  Plus,
  Store,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  DiningTable,
  KitchenOrder,
  OrderStatus,
  Reservation,
  ReservationStatus,
  TableStatus,
} from '../../types/gastrobar';

interface SalonPedidosViewProps {
  subView: 'salon-mesas' | 'salon-comandas' | 'salon-reservas';
  tables: DiningTable[];
  orders: KitchenOrder[];
  reservations: Reservation[];
  currency: string;
  onChangeTableStatus: (tableId: string, nextStatus: TableStatus) => void;
  onSettleTable: (tableId: string) => void;
  onAdvanceOrder: (orderId: string) => void;
  onOpenNewOrderForTable: (tableNumber?: number) => void;
  onUpdateReservationStatus: (resId: string, status: ReservationStatus) => void;
  onOpenNewReservation: () => void;
}

export const SalonPedidosView: React.FC<SalonPedidosViewProps> = ({
  subView,
  tables,
  orders,
  reservations,
  currency,
  onChangeTableStatus,
  onSettleTable,
  onAdvanceOrder,
  onOpenNewOrderForTable,
  onUpdateReservationStatus,
  onOpenNewReservation,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'Todas' | 'Salón Principal' | 'Terraza' | 'Barra'>('Todas');
  const [orderFilter, setOrderFilter] = useState<'Todos' | OrderStatus>('Todos');

  if (subView === 'salon-mesas') {
    const filteredTables =
      zoneFilter === 'Todas' ? tables : tables.filter((t) => t.zone === zoneFilter);

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-zinc-900">
              Control de Mesas y Zonas
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Asigna comensales, toma pedidos directos o realiza el cobro de cuenta para liberar mesa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1 self-start sm:self-auto">
            {(['Todas', 'Salón Principal', 'Terraza', 'Barra'] as const).map((zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => setZoneFilter(zone)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  zoneFilter === zone
                    ? 'bg-white text-orange-700 font-semibold shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {zone}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTables.map((table) => {
            const isFree = table.status === TableStatus.LIBRE;
            const isOccupied = table.status === TableStatus.OCUPADA;
            const isCuenta = table.status === TableStatus.CUENTA;
            const isReserved = table.status === TableStatus.RESERVADA;

            return (
              <div
                key={table.id}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  isOccupied
                    ? 'border-orange-300 bg-white'
                    : isCuenta
                    ? 'border-red-300 bg-red-50/40'
                    : isReserved
                    ? 'border-zinc-300 bg-zinc-50'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-zinc-900">
                          Mesa {table.number}
                        </h3>
                        <span className="text-xs text-zinc-400">·</span>
                        <span className="text-xs font-medium text-zinc-500">{table.zone}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-zinc-600">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-zinc-400" />
                          <span className="font-mono tabular-nums">
                            {table.currentGuestCount ?? 0}/{table.capacity} pers.
                          </span>
                        </span>
                        {table.waiter && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{table.waiter}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <span
                      className={`text-xs font-bold ${
                        isOccupied
                          ? 'text-orange-600'
                          : isCuenta
                          ? 'text-red-700'
                          : isReserved
                          ? 'text-zinc-700'
                          : 'text-zinc-500'
                      }`}
                    >
                      {table.status}
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between border-t border-zinc-100 pt-3">
                    <span className="text-xs text-zinc-500">
                      {table.openedAt ? `Inicio ${table.openedAt}` : 'Sin consumo activo'}
                    </span>
                    <span className="font-mono text-lg font-bold tabular-nums text-zinc-900">
                      {currency}{table.currentTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
                  {isFree && (
                    <>
                      <button
                        type="button"
                        onClick={() => onChangeTableStatus(table.id, TableStatus.OCUPADA)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
                      >
                        <Store className="h-3.5 w-3.5" />
                        <span>Ocupar Mesa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeTableStatus(table.id, TableStatus.RESERVADA)}
                        className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
                      >
                        Reservar
                      </button>
                    </>
                  )}

                  {isReserved && (
                    <>
                      <button
                        type="button"
                        onClick={() => onChangeTableStatus(table.id, TableStatus.OCUPADA)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Sentar Clientes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeTableStatus(table.id, TableStatus.LIBRE)}
                        className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
                      >
                        Liberar
                      </button>
                    </>
                  )}

                  {isOccupied && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenNewOrderForTable(table.number)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Tomar Pedido</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeTableStatus(table.id, TableStatus.CUENTA)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        <span>Pedir Cuenta</span>
                      </button>
                    </>
                  )}

                  {isCuenta && (
                    <>
                      <button
                        type="button"
                        onClick={() => onSettleTable(table.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Cobrar y Liberar ({currency}{table.currentTotal.toFixed(2)})</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (subView === 'salon-comandas') {
    const filteredOrders =
      orderFilter === 'Todos' ? orders : orders.filter((o) => o.status === orderFilter);

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-zinc-900">
              Comandas en Cocina y Parrilla
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Gestiona la cola de preparación en brasa y confirma las entregas en salón.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1">
              {(['Todos', OrderStatus.PREPARACION, OrderStatus.LISTO, OrderStatus.ENTREGADO] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      orderFilter === st
                        ? 'bg-white text-orange-700 font-semibold shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenNewOrderForTable()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva Comanda</span>
            </button>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
            <ClipboardList className="mx-auto h-9 w-9 text-zinc-400" />
            <h3 className="mt-3 font-display text-base font-bold text-zinc-900">
              No hay comandas en esta vista
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              Crea una nueva comanda o cambia el filtro de estado para visualizar el historial.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Flame
                        className={`h-4 w-4 ${
                          order.status === OrderStatus.PREPARACION
                            ? 'text-orange-600'
                            : order.status === OrderStatus.LISTO
                            ? 'text-red-700'
                            : 'text-zinc-400'
                        }`}
                      />
                      <span className="font-mono font-bold text-zinc-900">{order.code}</span>
                      <span className="text-zinc-300">·</span>
                      <span className="font-semibold text-orange-700">
                        Mesa {order.tableNumber}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono tabular-nums text-zinc-500">
                        {order.createdAt}
                      </span>
                      <span className="text-zinc-300">·</span>
                      <span
                        className={`font-bold ${
                          order.status === OrderStatus.PREPARACION
                            ? 'text-orange-700'
                            : order.status === OrderStatus.LISTO
                            ? 'text-red-700'
                            : 'text-zinc-500'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-2">
                    {order.items.map((item, idx) => (
                      <li
                        key={`${order.id}-${idx}`}
                        className="flex items-start justify-between gap-3 text-sm"
                      >
                        <div>
                          <span className="font-mono font-semibold text-orange-700 mr-2 tabular-nums">
                            {item.quantity}x
                          </span>
                          <span className="font-medium text-zinc-800">{item.name}</span>
                          {item.notes && (
                            <div className="ml-6 text-xs text-red-700 font-medium">
                              Nota: {item.notes}
                            </div>
                          )}
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-zinc-700 shrink-0">
                          {currency}{(item.quantity * item.unitPrice).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <div className="text-xs text-zinc-500">
                    Mesero: <span className="font-medium text-zinc-800">{order.waiter}</span>
                    <span className="mx-1.5 text-zinc-300">·</span>
                    Total:{' '}
                    <span className="font-mono font-bold tabular-nums text-zinc-900">
                      {currency}{order.total.toFixed(2)}
                    </span>
                  </div>

                  {order.status !== OrderStatus.ENTREGADO ? (
                    <button
                      type="button"
                      onClick={() => onAdvanceOrder(order.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap ${
                        order.status === OrderStatus.PREPARACION
                          ? 'bg-orange-600 hover:bg-orange-700'
                          : 'bg-red-700 hover:bg-red-800'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {order.status === OrderStatus.PREPARACION
                          ? 'Marcar Listo'
                          : 'Entregar en Mesa'}
                      </span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-zinc-500">Completada</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Reservations view
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Agenda de Reservas
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Confirma llegadas, asigna zona y registra nuevas reservaciones de clientes.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewReservation}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 whitespace-nowrap shrink-0"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Nueva Reserva</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
              <tr>
                <th className="px-5 py-3.5">Cliente</th>
                <th className="px-4 py-3.5">Fecha y Hora</th>
                <th className="px-4 py-3.5">Zona</th>
                <th className="px-4 py-3.5 text-right">Personas</th>
                <th className="px-4 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {reservations.map((res) => (
                <tr key={res.id} className="hover:bg-zinc-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-zinc-900">{res.customerName}</div>
                    <div className="font-mono text-xs text-zinc-500">{res.phone}</div>
                    {res.notes && (
                      <div className="mt-0.5 text-xs text-orange-700">{res.notes}</div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-zinc-700 whitespace-nowrap">
                    {res.date} · {res.time}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-zinc-700 whitespace-nowrap">
                    {res.zone}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-zinc-900">
                    {res.guests}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`text-xs font-bold ${
                        res.status === ReservationStatus.CONFIRMADA
                          ? 'text-orange-700'
                          : res.status === ReservationStatus.SENTADA
                          ? 'text-zinc-800'
                          : res.status === ReservationStatus.CANCELADA
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {res.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {res.status === ReservationStatus.PENDIENTE && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateReservationStatus(res.id, ReservationStatus.CONFIRMADA)
                          }
                          className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                        >
                          Confirmar
                        </button>
                      )}
                      {res.status === ReservationStatus.CONFIRMADA && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateReservationStatus(res.id, ReservationStatus.SENTADA)
                          }
                          className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                        >
                          Sentar
                        </button>
                      )}
                      {res.status !== ReservationStatus.CANCELADA &&
                        res.status !== ReservationStatus.SENTADA && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateReservationStatus(res.id, ReservationStatus.CANCELADA)
                            }
                            aria-label={`Cancelar reserva de ${res.customerName}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancelar</span>
                          </button>
                        )}
                    </div>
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

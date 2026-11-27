import React from 'react';
import { CalendarPlus, Menu, Plus } from 'lucide-react';
import { NavSectionId } from '../types/gastrobar';

interface TopBarProps {
  activeSection: NavSectionId;
  onOpenMobileMenu: () => void;
  onOpenNewOrder: () => void;
  onOpenNewReservation: () => void;
}

const SECTION_BREADCRUMB: Record<NavSectionId, { module: string; title: string }> = {
  resumen: { module: 'Inicio', title: 'Dashboard Principal' },
  'gtc45-matriz': { module: 'Matriz de Riesgos GTC 45', title: 'Matriz de Riesgos en un Gastrobar' },
  'gtc45-evaluacion': { module: 'Matriz de Riesgos GTC 45', title: 'Criterios y Calculadora GTC 45' },
  'sst-planear': { module: 'Política SST y Organigrama', title: '1. Planear · Partes Interesadas' },
  'sst-politica': { module: 'Política SST y Organigrama', title: '2. Hacer · Política de SST' },
  'sst-organigrama': { module: 'Política SST y Organigrama', title: '2. Hacer · Organigrama y Correos' },
  'sst-verificar': { module: 'Política SST y Organigrama', title: '3. Verificar · Lista de Chequeo' },
  'sst-actuar': { module: 'Política SST y Organigrama', title: '4. Actuar · Envíos y Trazabilidad' },
  'normograma-matriz': { module: 'Normograma Legal', title: 'Normograma Adaptable por Empresa' },
  'normograma-catalogo': { module: 'Normograma Legal', title: 'Banco de Normas por Sector' },
  'psico-evaluaciones': { module: 'Batería Psicosocial', title: 'Evaluaciones Oficiales y Niveles de Riesgo' },
  'psico-intervencion': { module: 'Batería Psicosocial', title: 'Intervención y Seguimiento Psicosocial' },
  'plan-anual-matriz': { module: 'Plan Anual de Trabajo', title: 'Objetivos, Presupuesto y Seguimiento' },
  'plan-anual-cronograma': { module: 'Plan Anual de Trabajo', title: 'Cronograma Gantt y Evidencias' },
  'diagnostico-resumen': { module: 'Diagnóstico Observacional SST', title: 'Resumen Ejecutivo e Índices SENA' },
  'diagnostico-instrumento': { module: 'Diagnóstico Observacional SST', title: 'Instrumento Completo (11 Capítulos)' },
  'sheets-sync': { module: 'Google Sheets y Drive', title: 'Sincronización SG-SST con Google Sheets' },
  'sheets-visor': { module: 'Google Sheets y Drive', title: 'Explorador de Drive y Editor de Hojas' },
  'carta-brasa': { module: 'Carta y Parrilla', title: 'Platos a la Brasa' },
  'carta-entradas': { module: 'Carta y Parrilla', title: 'Entradas y Piqueos' },
  'carta-bebidas': { module: 'Carta y Parrilla', title: 'Bebidas y Coctelería' },
  'carta-combos': { module: 'Carta y Parrilla', title: 'Combos y Promociones' },
  'salon-mesas': { module: 'Salón y Pedidos', title: 'Control de Mesas' },
  'salon-comandas': { module: 'Salón y Pedidos', title: 'Comandas en Cocina' },
  'salon-reservas': { module: 'Salón y Pedidos', title: 'Reservas del Día' },
  'inventario-stock': { module: 'Inventario y Compras', title: 'Stock de Insumos' },
  'inventario-proveedores': { module: 'Inventario y Compras', title: 'Proveedores' },
  'caja-movimientos': { module: 'Caja y Reportes', title: 'Movimientos de Caja' },
  'caja-reportes': { module: 'Caja y Reportes', title: 'Resumen de Ventas' },
  'admin-datos': { module: 'Administración', title: 'Datos del Gastrobar' },
  'admin-personal': { module: 'Administración', title: 'Personal y Turnos' },
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onOpenMobileMenu,
  onOpenNewOrder,
  onOpenNewReservation,
}) => {
  const crumb = SECTION_BREADCRUMB[activeSection];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-zinc-200 bg-white px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú vertical"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 lg:hidden shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline font-medium text-zinc-500 whitespace-nowrap shrink-0">
            Palos Llanos
          </span>
          <span className="hidden sm:inline text-zinc-300" aria-hidden="true">
            /
          </span>
          <span className="hidden md:inline font-medium text-zinc-600 whitespace-nowrap shrink-0">
            {crumb.module}
          </span>
          <span className="hidden md:inline text-zinc-300" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base sm:text-lg font-bold text-zinc-900 truncate">
            {crumb.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenNewReservation}
          className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 transition-colors duration-150 hover:bg-zinc-100 whitespace-nowrap shrink-0"
        >
          <CalendarPlus className="h-4 w-4 text-red-700 shrink-0" />
          <span>Reservar Mesa</span>
        </button>

        <button
          type="button"
          onClick={onOpenNewOrder}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-orange-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Nueva Comanda</span>
        </button>
      </div>
    </header>
  );
};

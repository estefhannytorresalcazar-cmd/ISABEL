import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  Calculator,
  CalendarCheck,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileSignature,
  FileSpreadsheet,
  Flame,
  FolderCheck,
  Layers,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  Network,
  Package,
  RefreshCw,
  Scale,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Store,
  Table2,
  Truck,
  Users,
  UtensilsCrossed,
  Wine,
  X,
} from 'lucide-react';
import { NavSectionId } from '../types/gastrobar';

export interface SidebarSubItem {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

export interface SidebarModule {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: SidebarSubItem[];
}

interface VerticalSidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  expandedModules: Record<string, boolean>;
  onToggleModule: (moduleId: string) => void;
  onExpandAll: (expand: boolean) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    priorityRisks: number;
    pendingDocs: number;
    totalNorms: number;
    psychosocialPriority: number;
    annualPlanPending: number;
    observationalPriority: number;
    activeOrders: number;
    occupiedTables: number;
    pendingReservations: number;
    lowStock: number;
  };
}

export const VerticalSidebar: React.FC<VerticalSidebarProps> = ({
  activeSection,
  onSelectSection,
  expandedModules,
  onToggleModule,
  onExpandAll,
  isMobileOpen,
  onCloseMobile,
  counts,
}) => {
  const [logoError, setLogoError] = useState(false);

  const modules: SidebarModule[] = [
    {
      id: 'gtc45',
      label: 'Matriz de Riesgos de la GTC 45 en un Gastrobar',
      icon: ShieldAlert,
      items: [
        {
          id: 'gtc45-matriz',
          label: 'Matriz Completa GTC 45',
          icon: FileSpreadsheet,
          count: counts.priorityRisks,
        },
        {
          id: 'gtc45-evaluacion',
          label: 'Criterios y Calculadora',
          icon: Calculator,
        },
      ],
    },
    {
      id: 'sst',
      label: 'Política de SST y Organigrama de Funciones',
      icon: FileSignature,
      items: [
        {
          id: 'sst-planear',
          label: '1. Planear: Partes Interesadas',
          icon: Users,
        },
        {
          id: 'sst-politica',
          label: '2. Hacer: Política de SST',
          icon: FileSignature,
        },
        {
          id: 'sst-organigrama',
          label: '2. Hacer: Organigrama y Correos',
          icon: Network,
        },
        {
          id: 'sst-verificar',
          label: '3. Verificar: Lista de Chequeo',
          icon: ClipboardCheck,
          count: counts.pendingDocs,
        },
        {
          id: 'sst-actuar',
          label: '4. Actuar: Envíos y Trazabilidad',
          icon: Megaphone,
        },
      ],
    },
    {
      id: 'normograma',
      label: 'Normograma Legal por Empresa',
      icon: Scale,
      items: [
        {
          id: 'normograma-matriz',
          label: 'Normograma Adaptable',
          icon: Scale,
          count: counts.totalNorms,
        },
        {
          id: 'normograma-catalogo',
          label: 'Banco por Actividad',
          icon: BookOpen,
        },
      ],
    },
    {
      id: 'psico',
      label: 'Batería de Riesgos Psicosociales',
      icon: Brain,
      items: [
        {
          id: 'psico-evaluaciones',
          label: 'Evaluaciones y Niveles',
          icon: ClipboardList,
          count: counts.psychosocialPriority,
        },
        {
          id: 'psico-intervencion',
          label: 'Intervención y Seguimiento',
          icon: Activity,
        },
      ],
    },
    {
      id: 'plan-anual',
      label: 'Plan Anual de Trabajo',
      icon: CalendarRange,
      items: [
        {
          id: 'plan-anual-matriz',
          label: 'Objetivos y Actividades',
          icon: ClipboardList,
          count: counts.annualPlanPending,
        },
        {
          id: 'plan-anual-cronograma',
          label: 'Cronograma y Evidencias',
          icon: FolderCheck,
        },
      ],
    },
    {
      id: 'diagnostico',
      label: 'Diagnóstico Observacional SST',
      icon: ClipboardCheck,
      items: [
        {
          id: 'diagnostico-resumen',
          label: 'Resumen e Índices SENA',
          icon: BarChart3,
          count: counts.observationalPriority,
        },
        {
          id: 'diagnostico-instrumento',
          label: 'Instrumento Completo (11 Cap.)',
          icon: ListChecks,
        },
      ],
    },
    {
      id: 'sheets',
      label: 'Google Sheets y Drive',
      icon: FileSpreadsheet,
      items: [
        {
          id: 'sheets-sync',
          label: 'Sincronización SG-SST',
          icon: RefreshCw,
        },
        {
          id: 'sheets-visor',
          label: 'Explorador y Editor',
          icon: Table2,
        },
      ],
    },
    {
      id: 'carta',
      label: 'Carta y Parrilla',
      icon: Flame,
      items: [
        { id: 'carta-brasa', label: 'Platos a la Brasa', icon: Flame },
        { id: 'carta-entradas', label: 'Entradas y Piqueos', icon: UtensilsCrossed },
        { id: 'carta-bebidas', label: 'Bebidas y Coctelería', icon: Wine },
        { id: 'carta-combos', label: 'Combos y Promos', icon: Layers },
      ],
    },
    {
      id: 'salon',
      label: 'Salón y Pedidos',
      icon: Store,
      items: [
        { id: 'salon-mesas', label: 'Control de Mesas', icon: Store, count: counts.occupiedTables },
        { id: 'salon-comandas', label: 'Comandas en Cocina', icon: ClipboardList, count: counts.activeOrders },
        { id: 'salon-reservas', label: 'Reservas del Día', icon: CalendarCheck, count: counts.pendingReservations },
      ],
    },
    {
      id: 'inventario',
      label: 'Inventario y Compras',
      icon: Package,
      items: [
        { id: 'inventario-stock', label: 'Stock de Insumos', icon: Package, count: counts.lowStock },
        { id: 'inventario-proveedores', label: 'Proveedores', icon: Truck },
      ],
    },
    {
      id: 'caja',
      label: 'Caja y Reportes',
      icon: CreditCard,
      items: [
        { id: 'caja-movimientos', label: 'Movimientos de Caja', icon: CreditCard },
        { id: 'caja-reportes', label: 'Resumen de Ventas', icon: BarChart3 },
      ],
    },
    {
      id: 'admin',
      label: 'Administración',
      icon: Settings,
      items: [
        { id: 'admin-datos', label: 'Datos del Gastrobar', icon: SlidersHorizontal },
        { id: 'admin-personal', label: 'Personal y Turnos', icon: Users },
      ],
    },
  ];

  const allExpanded = modules.every((mod) => expandedModules[mod.id]);

  const handleNavClick = (sectionId: NavSectionId) => {
    onSelectSection(sectionId);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside
      aria-label="Menú vertical de módulos"
      className="flex h-full w-72 flex-col bg-gradient-to-b from-orange-600 via-orange-600 to-red-800 text-white shadow-xl border-r border-orange-700/60"
    >
      {/* Brand Logo Frame */}
      <div className="p-4 border-b border-orange-500/60">
        <div className="flex items-center justify-between gap-2 lg:hidden mb-3">
          <span className="text-xs font-semibold tracking-wide text-orange-100">
            Menú de Navegación
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-red-800/70 text-white hover:bg-red-900 focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleNavClick('resumen')}
          className="w-full rounded-xl bg-white p-2.5 shadow-sm transition-transform duration-150 hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-white"
        >
          {!logoError ? (
            <img
              src="/assets/aistudio/LOGO_D_PALOS_LLANOS_a3e8becf.jpg"
              alt="Palos Llanos Gastrobar"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-20 w-full object-contain mx-auto"
            />
          ) : (
            <div className="flex h-20 flex-col items-center justify-center rounded-lg bg-zinc-50 px-3 text-center">
              <span className="font-display text-lg font-extrabold tracking-tight text-red-700">
                PALOS LLANOS
              </span>
              <span className="text-xs font-semibold text-orange-600">GASTROBAR</span>
            </div>
          )}
        </button>
      </div>

      {/* Primary Overview Button */}
      <div className="px-3 pt-4 pb-2">
        <button
          type="button"
          onClick={() => handleNavClick('resumen')}
          className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white ${
            activeSection === 'resumen'
              ? 'bg-white text-orange-700 shadow-sm'
              : 'bg-orange-700/50 text-white hover:bg-red-700/80'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>Dashboard Principal</span>
          </span>
        </button>
      </div>

      {/* Accordion Header Controls */}
      <div className="flex items-center justify-between px-4 py-2">
        <span className="text-xs font-semibold text-orange-100">Módulos operativos</span>
        <button
          type="button"
          onClick={() => onExpandAll(!allExpanded)}
          className="rounded-md px-2 py-1 text-xs font-medium text-orange-100 hover:bg-orange-700/60 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {allExpanded ? 'Contraer' : 'Desplegar todo'}
        </button>
      </div>

      {/* Scrollable Vertical Modules Accordion */}
      <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 pb-4 space-y-1.5">
        {modules.map((mod) => {
          const isOpen = !!expandedModules[mod.id];
          const hasActiveChild = mod.items.some((item) => item.id === activeSection);
          const ModuleIcon = mod.icon;

          return (
            <div
              key={mod.id}
              className={`rounded-xl border transition-colors duration-150 ${
                hasActiveChild || isOpen
                  ? 'border-orange-400/50 bg-orange-700/40'
                  : 'border-transparent bg-orange-700/20 hover:bg-orange-700/35'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onToggleModule(mod.id)}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-white transition-colors hover:bg-red-700/40 focus-visible:outline-2 focus-visible:outline-white"
              >
                <span className="flex items-start gap-2.5 min-w-0">
                  <ModuleIcon className="h-4 w-4 mt-0.5 shrink-0 text-orange-100" />
                  <span className="leading-snug">{mod.label}</span>
                </span>
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-orange-100" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-orange-200" />
                )}
              </button>

              {isOpen && (
                <div className="px-2 pb-2 pt-0.5 space-y-1">
                  {mod.items.map((item) => {
                    const SubIcon = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white ${
                          isActive
                            ? 'bg-white text-red-700 font-semibold shadow-sm'
                            : 'text-orange-50 hover:bg-red-800/55 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <SubIcon
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive ? 'text-orange-600' : 'text-orange-200'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {typeof item.count === 'number' && item.count > 0 && (
                          <span
                            className={`font-mono tabular-nums text-[11px] font-semibold ${
                              isActive ? 'text-orange-700' : 'text-orange-100'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Quick Footer Info */}
      <div className="border-t border-orange-500/50 bg-red-900/40 px-4 py-3 text-xs text-orange-100">
        <div className="font-semibold text-white">Palos Llanos Gastrobar</div>
        <div className="mt-0.5 text-orange-200">Turno activo · Servicio a la Brasa</div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <div className="hidden lg:block lg:shrink-0 h-screen sticky top-0">{sidebarContent}</div>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

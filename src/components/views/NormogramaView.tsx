import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SECTOR_CIIU_PRESETS, SECTOR_SPECIFIC_NORMS } from '../../data/normogramaData';
import {
  CompanyNormProfile,
  CompanySector,
  NavSectionId,
  NormComplianceStatus,
  NormogramaEntry,
  NormType,
} from '../../types/gastrobar';

interface NormogramaViewProps {
  subView: 'normograma-matriz' | 'normograma-catalogo';
  profile: CompanyNormProfile;
  norms: NormogramaEntry[];
  onNavigate: (section: NavSectionId) => void;
  onUpdateProfileAndAdapt: (nextProfile: CompanyNormProfile, adaptNorms: boolean) => void;
  onAddNorm: (norm: Omit<NormogramaEntry, 'id'>) => void;
  onUpdateNorm: (norm: NormogramaEntry) => void;
  onDeleteNorm: (id: string) => void;
}

const ALL_SECTORS: CompanySector[] = [
  'Gastrobar, Restaurantes y Alimentos',
  'Comercio y Retail',
  'Construcción e Ingeniería',
  'Manufactura e Industria',
  'Servicios, Tecnología y Oficinas',
  'Transporte y Logística',
  'Salud y Bienestar',
  'Transversal (Toda Empresa)',
];

export const NormogramaView: React.FC<NormogramaViewProps> = ({
  subView,
  profile,
  norms,
  onNavigate,
  onUpdateProfileAndAdapt,
  onAddNorm,
  onUpdateNorm,
  onDeleteNorm,
}) => {
  const [draftProfile, setDraftProfile] = useState<CompanyNormProfile>(profile);
  const [adaptNotice, setAdaptNotice] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Todos' | NormType>('Todos');
  const [statusFilter, setStatusFilter] = useState<'Todos' | NormComplianceStatus>('Todos');

  // Detail & Create modals
  const [selectedNorm, setSelectedNorm] = useState<NormogramaEntry | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Catalog sector selector
  const [catalogSector, setCatalogSector] = useState<
    Exclude<CompanySector, 'Transversal (Toda Empresa)'>
  >(
    profile.sector === 'Transversal (Toda Empresa)'
      ? 'Gastrobar, Restaurantes y Alimentos'
      : profile.sector
  );

  // New Norm form state
  const [newType, setNewType] = useState<NormType>('Resolución');
  const [newNumber, setNewNumber] = useState('');
  const [newYear, setNewYear] = useState('2026');
  const [newEntity, setNewEntity] = useState('Ministerio del Trabajo');
  const [newTitle, setNewTitle] = useState('');
  const [newArticles, setNewArticles] = useState('');
  const [newSector, setNewSector] = useState<CompanySector>(profile.sector);
  const [newValidity, setNewValidity] = useState<NormogramaEntry['validityStatus']>('Vigente');
  const [newObligation, setNewObligation] = useState('');
  const [newEvidence, setNewEvidence] = useState('');
  const [newResponsible, setNewResponsible] = useState('Gerente / Responsable SST');
  const [newCompliance, setNewCompliance] = useState<NormComplianceStatus>('En Proceso');

  const cumpleCount = norms.filter((n) => n.complianceStatus === 'Cumple').length;
  const processCount = norms.filter((n) => n.complianceStatus === 'En Proceso').length;
  const noCumpleCount = norms.filter((n) => n.complianceStatus === 'No Cumple').length;
  const compliancePct = norms.length > 0 ? Math.round((cumpleCount / norms.length) * 100) : 0;

  const filteredNorms = norms.filter((n) => {
    const q = search.toLowerCase();
    const matchesSearch =
      n.title.toLowerCase().includes(q) ||
      n.normNumber.toLowerCase().includes(q) ||
      n.issuingEntity.toLowerCase().includes(q) ||
      n.obligationSummary.toLowerCase().includes(q) ||
      n.sector.toLowerCase().includes(q);
    const matchesType = typeFilter === 'Todos' || n.normType === typeFilter;
    const matchesStatus = statusFilter === 'Todos' || n.complianceStatus === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const handleSectorChange = (sector: CompanySector) => {
    const preset = SECTOR_CIIU_PRESETS[sector];
    setDraftProfile({
      ...draftProfile,
      sector,
      ciiuCode: preset.ciiu,
      riskLevel: preset.defaultRisk,
    });
  };

  const handleApplyAdapt = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: CompanyNormProfile = {
      ...draftProfile,
      razonSocial: draftProfile.razonSocial.trim() || 'Mi Empresa S.A.S.',
      nit: draftProfile.nit.trim() || '900.000.000-1',
    };
    onUpdateProfileAndAdapt(cleaned, true);
    setAdaptNotice(
      `Normograma adaptado a "${cleaned.razonSocial}" para el sector "${cleaned.sector}" (Riesgo ${cleaned.riskLevel}).`
    );
    setTimeout(() => setAdaptNotice(null), 4500);
  };

  const handleCycleCompliance = (norm: NormogramaEntry) => {
    const nextOrder: Record<NormComplianceStatus, NormComplianceStatus> = {
      Cumple: 'En Proceso',
      'En Proceso': 'No Cumple',
      'No Cumple': 'Cumple',
    };
    onUpdateNorm({
      ...norm,
      complianceStatus: nextOrder[norm.complianceStatus],
      lastReviewDate: new Date().toISOString().slice(0, 10),
    });
  };

  const handleExportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = [
      'Razón Social',
      'NIT',
      'Actividad Económica',
      'Tipo Norma',
      'Número',
      'Año',
      'Entidad Emisora',
      'Título / Norma',
      'Artículos Aplicables',
      'Ámbito / Sector',
      'Vigencia',
      'Obligación Específica',
      'Evidencia de Cumplimiento',
      'Responsable',
      'Estado de Cumplimiento',
      'Última Revisión',
    ];
    const rows = norms.map((n) =>
      [
        esc(profile.razonSocial),
        esc(profile.nit),
        esc(profile.sector),
        esc(n.normType),
        esc(n.normNumber),
        esc(n.year),
        esc(n.issuingEntity),
        esc(n.title),
        esc(n.applicableArticles),
        esc(n.sector),
        esc(n.validityStatus),
        esc(n.obligationSummary),
        esc(n.evidenceRequired),
        esc(n.responsible),
        esc(n.complianceStatus),
        esc(n.lastReviewDate),
      ].join(',')
    );
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `normograma-${profile.razonSocial.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCreateNormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNumber.trim() || !newTitle.trim()) return;
    onAddNorm({
      normType: newType,
      normNumber: newNumber.trim(),
      year: newYear.trim() || '2026',
      issuingEntity: newEntity.trim() || 'Autoridad Competente',
      title: newTitle.trim(),
      applicableArticles: newArticles.trim() || 'Articulado general aplicable',
      sector: newSector,
      validityStatus: newValidity,
      obligationSummary:
        newObligation.trim() ||
        `Cumplimiento obligatorio aplicable a ${profile.razonSocial} según su actividad económica.`,
      evidenceRequired:
        newEvidence.trim() || 'Registro documental, actas o soportes vigentes.',
      responsible: newResponsible.trim() || 'Gerente / Administrador',
      complianceStatus: newCompliance,
      lastReviewDate: new Date().toISOString().slice(0, 10),
    });
    setNewNumber('');
    setNewTitle('');
    setNewArticles('');
    setNewObligation('');
    setNewEvidence('');
    setShowAddModal(false);
  };

  const renderTopSwitch = () => (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-200 bg-white p-2">
      <button
        type="button"
        onClick={() => onNavigate('normograma-matriz')}
        className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
          subView === 'normograma-matriz'
            ? 'bg-orange-600 text-white shadow-sm'
            : 'bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
        }`}
      >
        Normograma Legal de {profile.razonSocial}
      </button>
      <button
        type="button"
        onClick={() => onNavigate('normograma-catalogo')}
        className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
          subView === 'normograma-catalogo'
            ? 'bg-orange-600 text-white shadow-sm'
            : 'bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
        }`}
      >
        Banco de Normas por Actividad Económica
      </button>
    </div>
  );

  // =========================================================================
  // SUB-VIEW 2: BANCO DE NORMAS POR ACTIVIDAD ECONÓMICA
  // =========================================================================
  if (subView === 'normograma-catalogo') {
    const sectorNorms = SECTOR_SPECIFIC_NORMS[catalogSector] ?? [];
    const existingKeys = new Set(norms.map((n) => `${n.normType}-${n.normNumber}-${n.year}`));

    return (
      <div className="space-y-6">
        {renderTopSwitch()}

        <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold text-orange-100">
                Catálogo Normativo Multiempresa · Normas Vigentes
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold">
                Banco de Normas según Actividad Económica
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-orange-50">
                Explora normas vigentes por sector productivo e incorpóralas con un clic al normograma de <strong>{profile.razonSocial}</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-orange-700 hover:bg-orange-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Crear Norma Personalizada</span>
            </button>
          </div>
        </section>

        {/* Sector Buttons */}
        <div className="flex flex-wrap gap-2 rounded-xl border border-zinc-200 bg-white p-4">
          {(Object.keys(SECTOR_SPECIFIC_NORMS) as Exclude<CompanySector, 'Transversal (Toda Empresa)'>[]).map(
            (sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setCatalogSector(sec)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  catalogSector === sec
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {sec}
              </button>
            )
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sectorNorms.map((item) => {
            const key = `${item.normType}-${item.normNumber}-${item.year}`;
            const alreadyAdded = existingKeys.has(key);
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-bold text-orange-700">
                        {item.normType} {item.normNumber} de {item.year}
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold text-zinc-900">
                        {item.title}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-zinc-600 shrink-0">
                      {item.validityStatus}
                    </span>
                  </div>

                  <div className="mt-2 text-xs text-zinc-500">
                    {item.issuingEntity} · {item.applicableArticles}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-zinc-700">
                    {item.obligationSummary}
                  </p>
                  <div className="mt-2 rounded-lg bg-zinc-50 border border-zinc-200 p-2.5 text-xs text-zinc-600">
                    <strong className="text-zinc-900">Evidencia: </strong>
                    {item.evidenceRequired}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <span className="text-xs text-zinc-500">Responsable: {item.responsible}</span>
                  {alreadyAdded ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Incluida en Normograma</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const { id: _ignored, ...rest } = item;
                        onAddNorm({
                          ...rest,
                          lastReviewDate: new Date().toISOString().slice(0, 10),
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Agregar a {profile.razonSocial}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SUB-VIEW 1: NORMOGRAMA LEGAL ADAPTABLE
  // =========================================================================
  return (
    <div className="space-y-6">
      {renderTopSwitch()}

      {/* Header Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold text-orange-100">
              Matriz de Requisitos Legales Vigentes · Adaptable a Cualquier Empresa
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold">
              Normograma Legal · {profile.razonSocial}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-orange-50">
              NIT <span className="font-mono">{profile.nit}</span> · Actividad:{' '}
              <strong>{profile.sector}</strong> (CIIU <span className="font-mono">{profile.ciiuCode}</span> · Riesgo ARL {profile.riskLevel})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewSector(profile.sector);
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-orange-700 shadow-sm hover:bg-orange-50 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Agregar Norma</span>
            </button>
          </div>
        </div>
      </section>

      {/* Company Profile Adapter Form */}
      <form
        onSubmit={handleApplyAdapt}
        className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-orange-600" />
            <h3 className="font-display text-sm font-bold text-zinc-900">
              Adaptar Normograma según Razón Social y Actividad de la Empresa
            </h3>
          </div>
          <span className="text-xs text-zinc-500">
            Carga automáticamente las normas transversales y las propias del sector elegido
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-zinc-700">
              Razón Social de la Empresa
            </label>
            <input
              type="text"
              required
              value={draftProfile.razonSocial}
              onChange={(e) =>
                setDraftProfile({ ...draftProfile, razonSocial: e.target.value })
              }
              placeholder="Ej. Constructora Andes S.A.S."
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700">NIT</label>
            <input
              type="text"
              value={draftProfile.nit}
              onChange={(e) => setDraftProfile({ ...draftProfile, nit: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-zinc-700">
              ¿A qué se dedica la empresa? (Sector)
            </label>
            <select
              value={draftProfile.sector}
              onChange={(e) => handleSectorChange(e.target.value as CompanySector)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              {ALL_SECTORS.filter((s) => s !== 'Transversal (Toda Empresa)').map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 whitespace-nowrap"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Adaptar</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-600">CIIU:</span>
            <input
              type="text"
              value={draftProfile.ciiuCode}
              onChange={(e) => setDraftProfile({ ...draftProfile, ciiuCode: e.target.value })}
              className="w-28 rounded-md border border-zinc-300 px-2 py-1 font-mono text-xs focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-600">Trabajadores:</span>
            <input
              type="number"
              min="1"
              value={draftProfile.workerCount}
              onChange={(e) =>
                setDraftProfile({
                  ...draftProfile,
                  workerCount: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-20 rounded-md border border-zinc-300 px-2 py-1 font-mono text-xs focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-600">Nivel Riesgo ARL:</span>
            <select
              value={draftProfile.riskLevel}
              onChange={(e) =>
                setDraftProfile({
                  ...draftProfile,
                  riskLevel: e.target.value as CompanyNormProfile['riskLevel'],
                })
              }
              className="rounded-md border border-zinc-300 bg-white px-2 py-1 font-mono text-xs focus:border-orange-500 focus:outline-none"
            >
              <option value="I">Clase I</option>
              <option value="II">Clase II</option>
              <option value="III">Clase III</option>
              <option value="IV">Clase IV</option>
              <option value="V">Clase V</option>
            </select>
          </div>
        </div>

        {adaptNotice && (
          <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-2.5 text-xs font-semibold text-orange-900">
            {adaptNotice}
          </div>
        )}
      </form>

      {/* 4-Column Compliance KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Normas Vigentes</span>
            <Scale className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {norms.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Aplicables a {profile.razonSocial}</div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Cumplen</span>
            <CheckCircle2 className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-orange-700">
            {cumpleCount}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Con evidencia verificada</div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>En Proceso / Brechas</span>
            <Clock className="h-4 w-4 text-red-700" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-700">
            {processCount + noCumpleCount}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {processCount} en proceso · {noCumpleCount} no cumple
          </div>
        </div>

        <div className="rounded-xl border border-orange-300 bg-orange-600 p-4 text-white">
          <div className="text-xs font-medium text-orange-100">Cumplimiento Legal</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums">{compliancePct}%</div>
          <div className="mt-1 text-xs text-orange-100">Estado global del normograma</div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por número de norma, entidad o tema..."
              className="w-full rounded-lg border border-zinc-300 bg-zinc-50 py-2 pl-9 pr-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'Todos' | NormType)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:border-orange-500 focus:outline-none"
          >
            <option value="Todos">Todos los Tipos</option>
            <option value="Ley">Leyes</option>
            <option value="Decreto">Decretos</option>
            <option value="Resolución">Resoluciones</option>
            <option value="Norma Técnica">Normas Técnicas</option>
            <option value="Código / Ordenanza">Códigos / Ordenanzas</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1 self-start lg:self-auto">
          {(['Todos', 'Cumple', 'En Proceso', 'No Cumple'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-orange-700 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Normograma Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {filteredNorms.length === 0 ? (
          <div className="p-10 text-center">
            <BookOpen className="mx-auto h-9 w-9 text-orange-500" />
            <h3 className="mt-3 font-display text-base font-bold text-zinc-900">
              No se encontraron normas con este filtro
            </h3>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTypeFilter('Todos');
                setStatusFilter('Todos');
              }}
              className="mt-4 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              Ver Todas las Normas
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700">
                <tr>
                  <th className="px-4 py-3.5 min-w-[165px]">Norma y Vigencia</th>
                  <th className="px-4 py-3.5 min-w-[230px]">Título y Artículos Aplicables</th>
                  <th className="px-4 py-3.5 min-w-[240px]">Obligación y Evidencia en {profile.razonSocial}</th>
                  <th className="px-4 py-3.5 min-w-[140px]">Ámbito / Responsable</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Cumplimiento</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 align-top">
                {filteredNorms.map((norm) => (
                  <tr key={norm.id} className="hover:bg-orange-50/25">
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-bold text-orange-700">
                        {norm.normType} {norm.normNumber} / {norm.year}
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-600">{norm.issuingEntity}</div>
                      <div className="mt-1 text-[11px] font-semibold text-zinc-800">
                        Estado: {norm.validityStatus}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-zinc-900">{norm.title}</div>
                      <div className="mt-1 text-xs text-zinc-500">{norm.applicableArticles}</div>
                    </td>

                    <td className="px-4 py-3.5 text-xs leading-relaxed text-zinc-700">
                      <div>{norm.obligationSummary}</div>
                      <div className="mt-1.5 text-zinc-600">
                        <strong className="text-zinc-900">Evidencia: </strong>
                        {norm.evidenceRequired}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-semibold text-zinc-800">{norm.sector}</div>
                      <div className="mt-1 text-zinc-500">Resp.: {norm.responsible}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-zinc-400">
                        Rev. {norm.lastReviewDate}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCycleCompliance(norm)}
                        title="Clic para cambiar estado de cumplimiento"
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                          norm.complianceStatus === 'Cumple'
                            ? 'border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
                            : norm.complianceStatus === 'En Proceso'
                            ? 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        {norm.complianceStatus === 'Cumple' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : norm.complianceStatus === 'En Proceso' ? (
                          <Clock className="h-3.5 w-3.5" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        <span>{norm.complianceStatus}</span>
                      </button>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedNorm(norm)}
                          className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Ficha</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar norma ${norm.normNumber}`}
                          onClick={() => onDeleteNorm(norm.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Norm Detail & Edit Modal */}
      {selectedNorm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-orange-600 to-red-700 px-6 py-4 text-white">
              <div>
                <div className="font-mono text-xs font-semibold text-orange-100">
                  {selectedNorm.normType} {selectedNorm.normNumber} de {selectedNorm.year} ·{' '}
                  {selectedNorm.validityStatus}
                </div>
                <h3 className="font-display text-base font-bold">{selectedNorm.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNorm(null)}
                aria-label="Cerrar ficha"
                className="rounded-lg p-1.5 text-orange-100 hover:bg-red-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs sm:text-sm">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
                <div>
                  <strong className="text-zinc-900">Entidad Emisora: </strong>
                  {selectedNorm.issuingEntity}
                </div>
                <div>
                  <strong className="text-zinc-900">Artículos Aplicables: </strong>
                  {selectedNorm.applicableArticles}
                </div>
                <div>
                  <strong className="text-zinc-900">Ámbito: </strong>
                  {selectedNorm.sector}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700">
                  Obligación para {profile.razonSocial}
                </label>
                <textarea
                  rows={3}
                  value={selectedNorm.obligationSummary}
                  onChange={(e) => {
                    const next = { ...selectedNorm, obligationSummary: e.target.value };
                    setSelectedNorm(next);
                    onUpdateNorm(next);
                  }}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs sm:text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700">
                  Evidencia de Cumplimiento
                </label>
                <textarea
                  rows={2}
                  value={selectedNorm.evidenceRequired}
                  onChange={(e) => {
                    const next = { ...selectedNorm, evidenceRequired: e.target.value };
                    setSelectedNorm(next);
                    onUpdateNorm(next);
                  }}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs sm:text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-zinc-700">Responsable</label>
                  <input
                    type="text"
                    value={selectedNorm.responsible}
                    onChange={(e) => {
                      const next = { ...selectedNorm, responsible: e.target.value };
                      setSelectedNorm(next);
                      onUpdateNorm(next);
                    }}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700">
                    Estado de Cumplimiento
                  </label>
                  <select
                    value={selectedNorm.complianceStatus}
                    onChange={(e) => {
                      const next = {
                        ...selectedNorm,
                        complianceStatus: e.target.value as NormComplianceStatus,
                        lastReviewDate: new Date().toISOString().slice(0, 10),
                      };
                      setSelectedNorm(next);
                      onUpdateNorm(next);
                    }}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Cumple">Cumple</option>
                    <option value="En Proceso">En Proceso</option>
                    <option value="No Cumple">No Cumple</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-zinc-200 bg-zinc-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedNorm(null)}
                className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700"
              >
                Guardar y Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Norm Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between bg-orange-600 px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                <h3 className="font-display text-lg font-bold">
                  Agregar Norma para {profile.razonSocial}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1.5 text-orange-100 hover:bg-orange-700 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNormSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Tipo</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as NormType)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Ley">Ley</option>
                    <option value="Decreto">Decreto</option>
                    <option value="Resolución">Resolución</option>
                    <option value="Norma Técnica">Norma Técnica</option>
                    <option value="Código / Ordenanza">Código / Ordenanza</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Número</label>
                  <input
                    type="text"
                    required
                    value={newNumber}
                    onChange={(e) => setNewNumber(e.target.value)}
                    placeholder="Ej. 2674"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Año</label>
                  <input
                    type="text"
                    required
                    value={newYear}
                    onChange={(e) => setNewYear(e.target.value)}
                    placeholder="2026"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Vigencia</label>
                  <select
                    value={newValidity}
                    onChange={(e) =>
                      setNewValidity(e.target.value as NormogramaEntry['validityStatus'])
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Vigente">Vigente</option>
                    <option value="Actualizada">Actualizada</option>
                    <option value="Derogada">Derogada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Entidad Emisora</label>
                  <input
                    type="text"
                    value={newEntity}
                    onChange={(e) => setNewEntity(e.target.value)}
                    placeholder="Ej. Ministerio de Salud / Alcaldía"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Actividad / Sector al que Aplica
                  </label>
                  <select
                    value={newSector}
                    onChange={(e) => setNewSector(e.target.value as CompanySector)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    {ALL_SECTORS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Título / Descripción de la Norma
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej. Reglamento técnico de higiene, seguridad industrial o ambiental"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Artículos Aplicables
                </label>
                <input
                  type="text"
                  value={newArticles}
                  onChange={(e) => setNewArticles(e.target.value)}
                  placeholder="Ej. Arts. 4, 8 y 12"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Obligación Específica en {profile.razonSocial}
                </label>
                <textarea
                  rows={2}
                  value={newObligation}
                  onChange={(e) => setNewObligation(e.target.value)}
                  placeholder="Qué debe cumplir la empresa según a lo que se dedica..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Evidencia Requerida
                  </label>
                  <input
                    type="text"
                    value={newEvidence}
                    onChange={(e) => setNewEvidence(e.target.value)}
                    placeholder="Ej. Actas, certificados, planillas"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Cumplimiento</label>
                  <select
                    value={newCompliance}
                    onChange={(e) =>
                      setNewCompliance(e.target.value as NormComplianceStatus)
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Cumple">Cumple</option>
                    <option value="En Proceso">En Proceso</option>
                    <option value="No Cumple">No Cumple</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">Responsable</label>
                <input
                  type="text"
                  value={newResponsible}
                  onChange={(e) => setNewResponsible(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-zinc-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800"
                >
                  Guardar Norma
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

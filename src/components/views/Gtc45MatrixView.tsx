import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Info,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  Gtc45Classification,
  Gtc45NcValue,
  Gtc45NdValue,
  Gtc45NeValue,
  Gtc45RiskEntry,
  Gtc45RiskLevel,
} from '../../types/gastrobar';
import {
  evaluateGtc45Risk,
  NC_OPTIONS,
  ND_OPTIONS,
  NE_OPTIONS,
  sortRisksByPriority,
} from '../../utils/gtc45Math';

interface Gtc45MatrixViewProps {
  subView: 'gtc45-matriz' | 'gtc45-evaluacion';
  risks: Gtc45RiskEntry[];
  onAddRisk: (risk: Omit<Gtc45RiskEntry, 'id'>) => void;
  onUpdateRisk: (risk: Gtc45RiskEntry) => void;
  onDeleteRisk: (id: string) => void;
}

export const Gtc45MatrixView: React.FC<Gtc45MatrixViewProps> = ({
  subView,
  risks,
  onAddRisk,
  onUpdateRisk,
  onDeleteRisk,
}) => {
  const [search, setSearch] = useState('');
  const [processFilter, setProcessFilter] = useState<string>('Todos');
  const [levelFilter, setLevelFilter] = useState<'Todos' | Gtc45RiskLevel>('Todos');
  const [selectedRisk, setSelectedRisk] = useState<Gtc45RiskEntry | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // Interactive calculator state for gtc45-evaluacion
  const [calcNd, setCalcNd] = useState<Gtc45NdValue>(6);
  const [calcNe, setCalcNe] = useState<Gtc45NeValue>(4);
  const [calcNc, setCalcNc] = useState<Gtc45NcValue>(60);

  // New Risk form state
  const [formProcess, setFormProcess] = useState('Cocina y Parrilla');
  const [formZone, setFormZone] = useState('');
  const [formActivity, setFormActivity] = useState('');
  const [formTask, setFormTask] = useState('');
  const [formRoutine, setFormRoutine] = useState(true);
  const [formHazard, setFormHazard] = useState('');
  const [formClass, setFormClass] = useState<Gtc45Classification>(
    Gtc45Classification.FISICO
  );
  const [formEffects, setFormEffects] = useState('');
  const [formSource, setFormSource] = useState('');
  const [formMedium, setFormMedium] = useState('');
  const [formIndividual, setFormIndividual] = useState('');
  const [formNd, setFormNd] = useState<Gtc45NdValue>(6);
  const [formNe, setFormNe] = useState<Gtc45NeValue>(3);
  const [formNc, setFormNc] = useState<Gtc45NcValue>(25);
  const [formExposed, setFormExposed] = useState('4');
  const [formWorst, setFormWorst] = useState('');
  const [formLegal, setFormLegal] = useState(true);
  const [formElimination, setFormElimination] = useState('No aplica');
  const [formSubstitution, setFormSubstitution] = useState('No aplica');
  const [formEngineering, setFormEngineering] = useState('');
  const [formAdmin, setFormAdmin] = useState('');
  const [formEpp, setFormEpp] = useState('');

  const sortedRisks = sortRisksByPriority(risks);

  const countByLevel = {
    I: risks.filter((r) => evaluateGtc45Risk(r.nd, r.ne, r.nc).level === 'I').length,
    II: risks.filter((r) => evaluateGtc45Risk(r.nd, r.ne, r.nc).level === 'II').length,
    III: risks.filter((r) => evaluateGtc45Risk(r.nd, r.ne, r.nc).level === 'III').length,
    IV: risks.filter((r) => evaluateGtc45Risk(r.nd, r.ne, r.nc).level === 'IV').length,
  };

  const processes = ['Todos', ...Array.from(new Set(risks.map((r) => r.process)))];

  const filteredRisks = sortedRisks.filter((r) => {
    const evalRes = evaluateGtc45Risk(r.nd, r.ne, r.nc);
    const matchesSearch =
      r.hazardDescription.toLowerCase().includes(search.toLowerCase()) ||
      r.zone.toLowerCase().includes(search.toLowerCase()) ||
      r.activity.toLowerCase().includes(search.toLowerCase()) ||
      r.classification.toLowerCase().includes(search.toLowerCase());
    const matchesProc = processFilter === 'Todos' || r.process === processFilter;
    const matchesLevel = levelFilter === 'Todos' || evalRes.level === levelFilter;
    return matchesSearch && matchesProc && matchesLevel;
  });

  const handleExportCsv = () => {
    const headers = [
      'Proceso',
      'Zona/Lugar',
      'Actividad',
      'Tarea',
      'Rutinaria',
      'Peligro - Descripción',
      'Clasificación GTC 45',
      'Efectos Posibles',
      'Control Fuente',
      'Control Medio',
      'Control Individuo',
      'ND',
      'NE',
      'NP',
      'Interpretación NP',
      'NC',
      'NR',
      'Nivel de Riesgo',
      'Aceptabilidad del Riesgo',
      'Nro Expuestos',
      'Peor Consecuencia',
      'Requisito Legal',
      'Eliminación',
      'Sustitución',
      'Controles de Ingeniería',
      'Controles Administrativos',
      'EPP',
    ];

    const esc = (val: string | number | boolean) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = sortedRisks.map((r) => {
      const ev = evaluateGtc45Risk(r.nd, r.ne, r.nc);
      return [
        esc(r.process),
        esc(r.zone),
        esc(r.activity),
        esc(r.task),
        esc(r.routine ? 'Sí' : 'No'),
        esc(r.hazardDescription),
        esc(r.classification),
        esc(r.possibleEffects),
        esc(r.controlSource),
        esc(r.controlMedium),
        esc(r.controlIndividual),
        r.nd,
        r.ne,
        ev.np,
        esc(ev.npInterpretation),
        r.nc,
        ev.nr,
        esc(`Nivel ${ev.level}`),
        esc(ev.acceptability),
        r.exposedCount,
        esc(r.worstConsequence),
        esc(r.legalRequirement ? 'Sí' : 'No'),
        esc(r.elimination),
        esc(r.substitution),
        esc(r.engineeringControls),
        esc(r.adminControls),
        esc(r.epp),
      ].join(',');
    });

    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'matriz-riesgos-gtc45-palos-llanos-gastrobar.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formZone.trim() || !formHazard.trim()) return;
    onAddRisk({
      process: formProcess,
      zone: formZone.trim(),
      activity: formActivity.trim() || 'Operación general de gastrobar',
      task: formTask.trim() || 'Ejecución de tarea operativa',
      routine: formRoutine,
      hazardDescription: formHazard.trim(),
      classification: formClass,
      possibleEffects: formEffects.trim() || 'Lesión o afectación a la salud del trabajador',
      controlSource: formSource.trim() || 'Ninguno',
      controlMedium: formMedium.trim() || 'Ninguno',
      controlIndividual: formIndividual.trim() || 'Ninguno',
      nd: formNd,
      ne: formNe,
      nc: formNc,
      exposedCount: Math.max(1, Number(formExposed) || 1),
      worstConsequence: formWorst.trim() || 'Incapacidad laboral temporal o permanente',
      legalRequirement: formLegal,
      elimination: formElimination.trim() || 'No aplica',
      substitution: formSubstitution.trim() || 'No aplica',
      engineeringControls: formEngineering.trim() || 'Adecuación técnica de puesto',
      adminControls: formAdmin.trim() || 'Capacitación, inspección y procedimiento seguro',
      epp: formEpp.trim() || 'Según actividad',
    });
    setFormZone('');
    setFormActivity('');
    setFormTask('');
    setFormHazard('');
    setFormEffects('');
    setShowNewModal(false);
  };

  const renderLevelBadge = (level: Gtc45RiskLevel) => {
    switch (level) {
      case 'I':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-red-700">
            <AlertOctagon className="h-3.5 w-3.5 shrink-0" />
            <span>Nivel I · Crítico</span>
          </span>
        );
      case 'II':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-orange-700">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Nivel II · Alto</span>
          </span>
        );
      case 'III':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-700">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>Nivel III · Mejorable</span>
          </span>
        );
      case 'IV':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-zinc-700">
            <CheckCircle2 className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <span>Nivel IV · Aceptable</span>
          </span>
        );
    }
  };

  if (subView === 'gtc45-evaluacion') {
    const calcResult = evaluateGtc45Risk(calcNd, calcNe, calcNc);
    const byProcess = processes
      .filter((p) => p !== 'Todos')
      .map((proc) => {
        const items = risks.filter((r) => r.process === proc);
        const critical = items.filter(
          (r) =>
            evaluateGtc45Risk(r.nd, r.ne, r.nc).level === 'I' ||
            evaluateGtc45Risk(r.nd, r.ne, r.nc).level === 'II'
        ).length;
        return { process: proc, total: items.length, critical };
      });

    return (
      <div className="space-y-6">
        {/* Banner */}
        <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold text-orange-100">
                Metodología Oficial · Guía Técnica Colombiana GTC 45
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Criterios de Valoración y Calculadora de Riesgo (NP × NC)
              </h2>
              <p className="mt-1.5 text-sm text-orange-50">
                Simula el Nivel de Probabilidad (NP = ND × NE) y el Nivel de Riesgo (NR = NP × NC) para priorizar intervenciones en el gastrobar.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-orange-700 hover:bg-orange-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>Exportar Matriz CSV</span>
            </button>
          </div>
        </section>

        {/* Interactive Calculator + Process Summary */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7 rounded-xl border border-zinc-200 bg-white p-6">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <Calculator className="h-5 w-5 text-orange-600" />
              <h3 className="font-display text-base font-bold text-zinc-900">
                Calculadora Interactiva GTC 45
              </h3>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-2">
                  1. Nivel de Deficiencia (ND)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ND_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCalcNd(opt.value)}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        calcNd === opt.value
                          ? 'border-orange-600 bg-orange-600 text-white font-bold'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-2">
                  2. Nivel de Exposición (NE)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {NE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCalcNe(opt.value)}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        calcNe === opt.value
                          ? 'border-orange-600 bg-orange-600 text-white font-bold'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-2">
                  3. Nivel de Consecuencia (NC)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {NC_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCalcNc(opt.value)}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        calcNc === opt.value
                          ? 'border-red-700 bg-red-700 text-white font-bold'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Result Panel */}
            <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-zinc-500">NP (ND × NE)</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-900">
                    {calcResult.np}
                  </div>
                  <div className="text-xs font-medium text-orange-700">
                    {calcResult.npInterpretation}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500">NR (NP × NC)</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-900">
                    {calcResult.nr}
                  </div>
                  <div className="text-xs font-medium text-zinc-600">Puntaje total</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-zinc-500">Clasificación y Aceptabilidad</div>
                  <div className="mt-1">{renderLevelBadge(calcResult.level)}</div>
                  <div className="mt-1 text-xs font-semibold text-zinc-800">
                    {calcResult.acceptability}
                  </div>
                </div>
              </div>
              <p className="mt-3 border-t border-zinc-200 pt-2.5 text-xs text-zinc-700">
                <span className="font-semibold text-zinc-900">Significado: </span>
                {calcResult.levelMeaning}
              </p>
            </div>
          </div>

          {/* Summary by Gastrobar Process & Level Table */}
          <div className="xl:col-span-5 space-y-6">
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <h3 className="font-display text-base font-bold text-zinc-900">
                Distribución por Proceso del Gastrobar
              </h3>
              <div className="mt-4 space-y-3">
                {byProcess.map((row) => (
                  <div
                    key={row.process}
                    className="flex items-center justify-between border-b border-zinc-100 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <div className="text-sm font-semibold text-zinc-900">{row.process}</div>
                      <div className="text-xs text-zinc-500">
                        <span className="font-mono tabular-nums">{row.total}</span> peligros identificados
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          row.critical > 0 ? 'text-red-700' : 'text-zinc-600'
                        }`}
                      >
                        {row.critical} prioritarios (I–II)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <h3 className="font-display text-base font-bold text-zinc-900">
                Tabla Oficial Nivel de Riesgo (NR)
              </h3>
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-2">
                  <span className="font-mono font-bold text-red-700 shrink-0">I (4000 – 600)</span>
                  <span className="text-zinc-700">
                    Situación crítica. Suspender actividad e intervenir urgente. (No Aceptable)
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-2">
                  <span className="font-mono font-bold text-orange-700 shrink-0">II (500 – 150)</span>
                  <span className="text-zinc-700">
                    Corregir y adoptar medidas de control de inmediato. (Control Específico)
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-2">
                  <span className="font-mono font-bold text-amber-700 shrink-0">III (120 – 40)</span>
                  <span className="text-zinc-700">
                    Mejorar si es posible; justificar intervención. (Mejorable)
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono font-bold text-zinc-700 shrink-0">IV (20 – 0)</span>
                  <span className="text-zinc-700">
                    Mantener medidas existentes y revisiones periódicas. (Aceptable)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main GTC 45 Matrix View ('gtc45-matriz')
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-5 sm:p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold text-orange-100">
              Seguridad y Salud en el Trabajo · Norma Técnica GTC 45
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
              Matriz de Riesgos de la GTC 45 en un Gastrobar
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-orange-50">
              Identificación de peligros, valoración cuantitativa (ND × NE = NP; NP × NC = NR) y jerarquía de controles para Palos Llanos Gastrobar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-orange-300/60 bg-orange-700/60 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-orange-700 shadow-sm hover:bg-orange-50 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Agregar Peligro</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Risk Level Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setLevelFilter(levelFilter === 'I' ? 'Todos' : 'I')}
          className={`rounded-xl border p-4 text-left transition-colors ${
            levelFilter === 'I'
              ? 'border-red-600 bg-red-50'
              : 'border-zinc-200 bg-white hover:border-red-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-red-700">
            <span>Nivel I · Crítico</span>
            <AlertOctagon className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {countByLevel.I}
          </div>
          <div className="mt-1 text-xs text-zinc-500">NR 4000–600 · No Aceptable</div>
        </button>

        <button
          type="button"
          onClick={() => setLevelFilter(levelFilter === 'II' ? 'Todos' : 'II')}
          className={`rounded-xl border p-4 text-left transition-colors ${
            levelFilter === 'II'
              ? 'border-orange-600 bg-orange-50'
              : 'border-zinc-200 bg-white hover:border-orange-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-orange-700">
            <span>Nivel II · Alto</span>
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {countByLevel.II}
          </div>
          <div className="mt-1 text-xs text-zinc-500">NR 500–150 · Control Específico</div>
        </button>

        <button
          type="button"
          onClick={() => setLevelFilter(levelFilter === 'III' ? 'Todos' : 'III')}
          className={`rounded-xl border p-4 text-left transition-colors ${
            levelFilter === 'III'
              ? 'border-amber-500 bg-amber-50'
              : 'border-zinc-200 bg-white hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
            <span>Nivel III · Mejorable</span>
            <Info className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {countByLevel.III}
          </div>
          <div className="mt-1 text-xs text-zinc-500">NR 120–40 · Mejorable</div>
        </button>

        <button
          type="button"
          onClick={() => setLevelFilter(levelFilter === 'IV' ? 'Todos' : 'IV')}
          className={`rounded-xl border p-4 text-left transition-colors ${
            levelFilter === 'IV'
              ? 'border-zinc-500 bg-zinc-100'
              : 'border-zinc-200 bg-white hover:border-zinc-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-700">
            <span>Nivel IV · Aceptable</span>
            <CheckCircle2 className="h-4 w-4 text-zinc-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {countByLevel.IV}
          </div>
          <div className="mt-1 text-xs text-zinc-500">NR ≤ 20 · Aceptable</div>
        </button>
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
              placeholder="Buscar peligro, zona, tarea o clasificación..."
              className="w-full rounded-lg border border-zinc-300 bg-zinc-50 py-2 pl-9 pr-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={processFilter}
            onChange={(e) => setProcessFilter(e.target.value)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:border-orange-500 focus:outline-none"
          >
            {processes.map((p) => (
              <option key={p} value={p}>
                {p === 'Todos' ? 'Todos los Procesos' : p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1 self-start lg:self-auto">
          {(['Todos', 'I', 'II', 'III', 'IV'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                levelFilter === lvl
                  ? 'bg-white text-orange-700 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {lvl === 'Todos' ? 'Todos' : `Nivel ${lvl}`}
            </button>
          ))}
        </div>
      </div>

      {/* Full GTC 45 Matrix Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {filteredRisks.length === 0 ? (
          <div className="p-10 text-center">
            <FileSpreadsheet className="mx-auto h-9 w-9 text-orange-500" />
            <h3 className="mt-3 font-display text-base font-bold text-zinc-900">
              No hay registros para este filtro
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              Limpia los filtros o agrega un nuevo peligro bajo metodología GTC 45.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setProcessFilter('Todos');
                setLevelFilter('Todos');
              }}
              className="mt-4 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              Mostrar Toda la Matriz
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700">
                <tr>
                  <th className="px-4 py-3.5 min-w-[160px]">Proceso / Zona</th>
                  <th className="px-4 py-3.5 min-w-[240px]">Peligro y Clasificación GTC 45</th>
                  <th className="px-4 py-3.5 min-w-[190px]">Efectos Posibles</th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">ND</th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">NE</th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">NP</th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">NC</th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">NR</th>
                  <th className="px-4 py-3.5 min-w-[155px]">Nivel / Aceptabilidad</th>
                  <th className="px-4 py-3.5 min-w-[210px]">Medida Principal de Control</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredRisks.map((risk) => {
                  const ev = evaluateGtc45Risk(risk.nd, risk.ne, risk.nc);
                  return (
                    <tr key={risk.id} className="hover:bg-orange-50/30 align-top">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-zinc-900">{risk.process}</div>
                        <div className="mt-0.5 text-xs text-zinc-600">{risk.zone}</div>
                        <div className="mt-1 text-[11px] text-zinc-500">
                          {risk.routine ? 'Rutinaria' : 'No rutinaria'} ·{' '}
                          <span className="font-mono tabular-nums">{risk.exposedCount} exp.</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="text-xs font-bold text-orange-700">
                          {risk.classification}
                        </div>
                        <div className="mt-1 text-xs leading-relaxed text-zinc-800">
                          {risk.hazardDescription}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs leading-relaxed text-zinc-600">
                        {risk.possibleEffects}
                      </td>

                      <td className="px-3 py-3.5 text-right font-mono text-xs tabular-nums text-zinc-700">
                        {risk.nd}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs tabular-nums text-zinc-700">
                        {risk.ne}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-zinc-900">
                        {ev.np}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs tabular-nums text-zinc-700">
                        {risk.nc}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-sm font-bold tabular-nums text-zinc-900">
                        {ev.nr}
                      </td>

                      <td className="px-4 py-3.5">
                        <div>{renderLevelBadge(ev.level)}</div>
                        <div className="mt-1 text-[11px] font-medium text-zinc-600 leading-snug">
                          {ev.acceptability}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-zinc-700 leading-relaxed">
                        <div>
                          <span className="font-semibold text-zinc-900">Admin: </span>
                          {risk.adminControls}
                        </div>
                        <div className="mt-1">
                          <span className="font-semibold text-zinc-900">EPP: </span>
                          {risk.epp}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedRisk(risk)}
                            className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Ver Ficha</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Eliminar riesgo ${risk.zone}`}
                            onClick={() => onDeleteRisk(risk.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detailed Risk Sheet & Re-evaluation Modal */}
      {selectedRisk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-orange-600 to-red-700 px-6 py-4 text-white">
              <div>
                <div className="text-xs font-semibold text-orange-100">
                  Ficha Técnica GTC 45 · {selectedRisk.process}
                </div>
                <h3 className="font-display text-lg font-bold">{selectedRisk.zone}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRisk(null)}
                aria-label="Cerrar ficha"
                className="rounded-lg p-1.5 text-orange-100 hover:bg-red-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <div className="text-xs font-bold text-zinc-500">Actividad y Tarea</div>
                  <div className="mt-1 font-semibold text-zinc-900">{selectedRisk.activity}</div>
                  <div className="mt-1 text-xs text-zinc-600">{selectedRisk.task}</div>
                  <div className="mt-2 text-xs text-orange-700 font-semibold">
                    {selectedRisk.routine ? 'Actividad Rutinaria' : 'Actividad No Rutinaria'} ·{' '}
                    {selectedRisk.exposedCount} personas expuestas
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <div className="text-xs font-bold text-zinc-500">
                    Peligro ({selectedRisk.classification})
                  </div>
                  <div className="mt-1 font-medium text-zinc-900">
                    {selectedRisk.hazardDescription}
                  </div>
                  <div className="mt-2 text-xs text-red-700">
                    <span className="font-bold">Efectos: </span>
                    {selectedRisk.possibleEffects}
                  </div>
                </div>
              </div>

              {/* Controles Existentes */}
              <div>
                <h4 className="font-display text-xs font-bold text-zinc-500 mb-2">
                  Controles Existentes
                </h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-lg border border-zinc-200 p-3">
                    <div className="font-bold text-zinc-900">Fuente</div>
                    <p className="mt-1 text-zinc-600">{selectedRisk.controlSource}</p>
                  </div>
                  <div className="rounded-lg border border-zinc-200 p-3">
                    <div className="font-bold text-zinc-900">Medio</div>
                    <p className="mt-1 text-zinc-600">{selectedRisk.controlMedium}</p>
                  </div>
                  <div className="rounded-lg border border-zinc-200 p-3">
                    <div className="font-bold text-zinc-900">Individuo</div>
                    <p className="mt-1 text-zinc-600">{selectedRisk.controlIndividual}</p>
                  </div>
                </div>
              </div>

              {/* Re-evaluación GTC 45 en vivo */}
              <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h4 className="font-display text-sm font-bold text-zinc-900">
                    Valoración GTC 45 (Ajuste de ND, NE y NC)
                  </h4>
                  {renderLevelBadge(
                    evaluateGtc45Risk(selectedRisk.nd, selectedRisk.ne, selectedRisk.nc).level
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700">ND</label>
                    <select
                      value={selectedRisk.nd}
                      onChange={(e) => {
                        const updated = {
                          ...selectedRisk,
                          nd: Number(e.target.value) as Gtc45NdValue,
                        };
                        setSelectedRisk(updated);
                        onUpdateRisk(updated);
                      }}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none"
                    >
                      {ND_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700">NE</label>
                    <select
                      value={selectedRisk.ne}
                      onChange={(e) => {
                        const updated = {
                          ...selectedRisk,
                          ne: Number(e.target.value) as Gtc45NeValue,
                        };
                        setSelectedRisk(updated);
                        onUpdateRisk(updated);
                      }}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none"
                    >
                      {NE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700">NC</label>
                    <select
                      value={selectedRisk.nc}
                      onChange={(e) => {
                        const updated = {
                          ...selectedRisk,
                          nc: Number(e.target.value) as Gtc45NcValue,
                        };
                        setSelectedRisk(updated);
                        onUpdateRisk(updated);
                      }}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none"
                    >
                      {NC_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(() => {
                  const ev = evaluateGtc45Risk(
                    selectedRisk.nd,
                    selectedRisk.ne,
                    selectedRisk.nc
                  );
                  return (
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-800 border-t border-orange-200 pt-3">
                      <span>
                        NP = <strong className="font-mono">{ev.np}</strong> ({ev.npInterpretation})
                      </span>
                      <span>
                        NR = <strong className="font-mono">{ev.nr}</strong>
                      </span>
                      <span>
                        Aceptabilidad: <strong>{ev.acceptability}</strong>
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* Jerarquía de Controles */}
              <div>
                <h4 className="font-display text-xs font-bold text-zinc-500 mb-2">
                  Medidas de Intervención (Jerarquía de Controles GTC 45)
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="rounded-lg border border-zinc-200 px-3.5 py-2.5">
                    <span className="font-bold text-zinc-900">Eliminación: </span>
                    <span className="text-zinc-700">{selectedRisk.elimination}</span>
                  </div>
                  <div className="rounded-lg border border-zinc-200 px-3.5 py-2.5">
                    <span className="font-bold text-zinc-900">Sustitución: </span>
                    <span className="text-zinc-700">{selectedRisk.substitution}</span>
                  </div>
                  <div className="rounded-lg border border-zinc-200 px-3.5 py-2.5">
                    <span className="font-bold text-zinc-900">Controles de Ingeniería: </span>
                    <span className="text-zinc-700">{selectedRisk.engineeringControls}</span>
                  </div>
                  <div className="rounded-lg border border-zinc-200 px-3.5 py-2.5">
                    <span className="font-bold text-zinc-900">Controles Administrativos / Señalización: </span>
                    <span className="text-zinc-700">{selectedRisk.adminControls}</span>
                  </div>
                  <div className="rounded-lg border border-zinc-200 px-3.5 py-2.5">
                    <span className="font-bold text-zinc-900">Equipos y Elementos de Protección Personal (EPP): </span>
                    <span className="text-zinc-700">{selectedRisk.epp}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-zinc-200 bg-zinc-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedRisk(null)}
                className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700"
              >
                Cerrar Ficha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Risk Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between bg-orange-600 px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5" />
                <h3 className="font-display text-lg font-bold">
                  Registrar Nuevo Peligro GTC 45
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1.5 text-orange-100 hover:bg-orange-700 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Proceso / Área</label>
                  <select
                    value={formProcess}
                    onChange={(e) => setFormProcess(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Cocina y Parrilla">Cocina y Parrilla</option>
                    <option value="Salón y Atención">Salón y Atención</option>
                    <option value="Barra y Coctelería">Barra y Coctelería</option>
                    <option value="Bodega y Aseo">Bodega y Aseo</option>
                    <option value="Caja y Administración">Caja y Administración</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Zona / Lugar</label>
                  <input
                    type="text"
                    required
                    value={formZone}
                    onChange={(e) => setFormZone(e.target.value)}
                    placeholder="Ej. Freidora y plancha"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Actividad</label>
                  <input
                    type="text"
                    value={formActivity}
                    onChange={(e) => setFormActivity(e.target.value)}
                    placeholder="Ej. Fritura de papas y empanadas"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Tarea</label>
                  <input
                    type="text"
                    value={formTask}
                    onChange={(e) => setFormTask(e.target.value)}
                    placeholder="Ej. Filtrado y cambio de aceite"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Clasificación del Peligro (GTC 45)
                  </label>
                  <select
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value as Gtc45Classification)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    {Object.values(Gtc45Classification).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end gap-4">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-zinc-700">
                      N° Expuestos
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formExposed}
                      onChange={(e) => setFormExposed(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 pb-2 text-xs font-semibold text-zinc-700">
                    <input
                      type="checkbox"
                      checked={formRoutine}
                      onChange={(e) => setFormRoutine(e.target.checked)}
                      className="h-4 w-4 accent-orange-600"
                    />
                    <span>Rutinaria</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Descripción del Peligro
                </label>
                <input
                  type="text"
                  required
                  value={formHazard}
                  onChange={(e) => setFormHazard(e.target.value)}
                  placeholder="Ej. Salpicadura de aceite caliente a 180 °C"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Efectos Posibles
                </label>
                <input
                  type="text"
                  value={formEffects}
                  onChange={(e) => setFormEffects(e.target.value)}
                  placeholder="Ej. Quemaduras térmicas de segundo grado en antebrazos"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    ND (Deficiencia)
                  </label>
                  <select
                    value={formNd}
                    onChange={(e) => setFormNd(Number(e.target.value) as Gtc45NdValue)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none"
                  >
                    {ND_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    NE (Exposición)
                  </label>
                  <select
                    value={formNe}
                    onChange={(e) => setFormNe(Number(e.target.value) as Gtc45NeValue)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none"
                  >
                    {NE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    NC (Consecuencia)
                  </label>
                  <select
                    value={formNc}
                    onChange={(e) => setFormNc(Number(e.target.value) as Gtc45NcValue)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none"
                  >
                    {NC_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live Preview Box */}
              {(() => {
                const preview = evaluateGtc45Risk(formNd, formNe, formNc);
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2.5 text-xs">
                    <span>
                      Resultado GTC 45: <strong className="font-mono">NP = {preview.np}</strong> ·{' '}
                      <strong className="font-mono">NR = {preview.nr}</strong>
                    </span>
                    {renderLevelBadge(preview.level)}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Controles Administrativos
                  </label>
                  <input
                    type="text"
                    value={formAdmin}
                    onChange={(e) => setFormAdmin(e.target.value)}
                    placeholder="Ej. Procedimiento de cambio de aceite en frío"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    EPP Requerido
                  </label>
                  <input
                    type="text"
                    value={formEpp}
                    onChange={(e) => setFormEpp(e.target.value)}
                    placeholder="Ej. Guantes térmicos y careta facial"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-zinc-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800"
                >
                  Guardar en Matriz
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

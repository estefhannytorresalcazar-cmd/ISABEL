import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  AnnualPlanActivity,
  Gtc45Classification,
  Gtc45RiskEntry,
  NavSectionId,
  ObservationalBlockDef,
  ObservationalCategory,
  ObservationalChapterDef,
  ObservationalCriterion,
  ObservationalMetadata,
  ObservationalScore,
} from '../../types/gastrobar';
import { downloadObservationalDiagnosisExcel } from '../../utils/observationalExcel';
import {
  evaluateCriteriaGroup,
  evaluateGlobalDiagnosis,
} from '../../utils/observationalMath';

interface ObservationalDiagnosisViewProps {
  subView: 'diagnostico-resumen' | 'diagnostico-instrumento';
  metadata: ObservationalMetadata;
  chapters: ObservationalChapterDef[];
  blocks: ObservationalBlockDef[];
  criteria: ObservationalCriterion[];
  onNavigate: (section: NavSectionId) => void;
  onUpdateMetadata: (next: ObservationalMetadata) => void;
  onUpdateCriterion: (updated: ObservationalCriterion) => void;
  onPushFindingsToAnnualPlan: (
    activities: Omit<AnnualPlanActivity, 'id'>[]
  ) => number;
  onPushFindingsToGtc45: (risks: Omit<Gtc45RiskEntry, 'id'>[]) => number;
}

function categoryTextClass(cat: ObservationalCategory): string {
  switch (cat) {
    case 'ADECUADO':
      return 'text-emerald-700';
    case 'ACEPTABLE':
      return 'text-amber-700';
    case 'DEFICIENTE':
      return 'text-orange-700';
    case 'CRÍTICO':
      return 'text-red-700';
    default:
      return 'text-zinc-500';
  }
}

function categoryBarClass(cat: ObservationalCategory): string {
  switch (cat) {
    case 'ADECUADO':
      return 'bg-emerald-600';
    case 'ACEPTABLE':
      return 'bg-amber-500';
    case 'DEFICIENTE':
      return 'bg-orange-600';
    case 'CRÍTICO':
      return 'bg-red-700';
    default:
      return 'bg-zinc-300';
  }
}

function categoryRowBg(cat: ObservationalCategory): string {
  switch (cat) {
    case 'CRÍTICO':
      return 'bg-red-50/70';
    case 'DEFICIENTE':
      return 'bg-orange-50/70';
    case 'ACEPTABLE':
      return 'bg-amber-50/40';
    case 'ADECUADO':
      return 'bg-emerald-50/40';
    default:
      return 'bg-zinc-50';
  }
}

export const ObservationalDiagnosisView: React.FC<
  ObservationalDiagnosisViewProps
> = ({
  subView,
  metadata,
  chapters,
  blocks,
  criteria,
  onNavigate,
  onUpdateMetadata,
  onUpdateCriterion,
  onPushFindingsToAnnualPlan,
  onPushFindingsToGtc45,
}) => {
  const [selectedChapterFilter, setSelectedChapterFilter] = useState<number | 'ALL'>(
    'ALL'
  );
  const [priorityFilter, setPriorityFilter] = useState<
    'ALL' | 'LOW_SCORE' | 'CRITICAL_ONLY'
  >('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const {
    global,
    chapterSummaries,
    criticalChaptersCount,
    deficientChaptersCount,
    lowScoreItems,
  } = useMemo(
    () => evaluateGlobalDiagnosis(chapters, criteria),
    [chapters, criteria]
  );

  const handleDownloadExcel = () => {
    downloadObservationalDiagnosisExcel({
      metadata,
      chapters,
      blocks,
      criteria,
    });
    setSyncNotice(
      'Archivo Excel (.xlsx) del Instrumento Diagnóstico Observacional SENA descargado correctamente.'
    );
  };

  const handleArticulateAnnualPlan = () => {
    const priorityBlocks = blocks
      .map((blk) => {
        const blkItems = criteria.filter((c) => c.blockId === blk.id);
        const evalRes = evaluateCriteriaGroup(blkItems);
        const lowItems = blkItems.filter((i) => i.score === 1 || i.score === 2);
        return { blk, evalRes, lowItems };
      })
      .filter(
        ({ evalRes, lowItems }) =>
          lowItems.length > 0 &&
          (evalRes.category === 'CRÍTICO' || evalRes.category === 'DEFICIENTE')
      );

    const newActivities: Omit<AnnualPlanActivity, 'id'>[] = priorityBlocks.map(
      ({ blk, evalRes, lowItems }) => ({
        year: 2026,
        code: `SENA-${blk.id}`,
        objectiveId: evalRes.category === 'CRÍTICO' ? 'obj-2026-4' : 'obj-2026-2',
        phvaPhase: 'Hacer',
        activityName: `Intervención Diagnóstico SENA · ${blk.title} (${lowItems.length} hallazgos)`,
        goalTarget: `Elevar bloque ${blk.id} de ${evalRes.category} (${evalRes.percentage ?? 0}%) a >= 85% ADECUADO.`,
        responsible: 'Administrador / Responsable SG-SST',
        resources: 'Humanos (Equipo SST y líderes de área), Físicos y Financieros según hallazgo',
        budgetAssigned: evalRes.category === 'CRÍTICO' ? 850000 : 450000,
        budgetExecuted: 0,
        scheduledMonths: [11, 12],
        executedMonths: [],
        plannedDate: '2026-12-20',
        progressPercent: 0,
        status: evalRes.category === 'CRÍTICO' ? 'Atrasada' : 'Programada',
        evidences: [],
        observations: lowItems
          .map((i) => `${i.id}: ${i.observations || i.criterion}`)
          .join(' | '),
      })
    );

    const added = onPushFindingsToAnnualPlan(newActivities);
    setSyncNotice(
      added > 0
        ? `Se articularon ${added} actividades correctivas desde los bloques Críticos/Deficientes al Plan Anual de Trabajo 2026.`
        : 'Todos los bloques críticos y deficientes de este diagnóstico ya están registrados en el Plan Anual de Trabajo.'
    );
  };

  const handleArticulateGtc45 = () => {
    const criticalAndDeficient = criteria.filter(
      (c) => c.score === 1 || (c.score === 2 && c.isCriticalFlag)
    );

    const mapClassification = (chapterId: number): Gtc45Classification => {
      switch (chapterId) {
        case 3:
          return Gtc45Classification.FISICO;
        case 4:
          return Gtc45Classification.BIOMECANICO;
        case 6:
          return Gtc45Classification.SEGURIDAD_ELECTRICO;
        case 7:
          return Gtc45Classification.QUIMICO;
        case 11:
          return Gtc45Classification.BIOLOGICO;
        case 10:
          return Gtc45Classification.SEGURIDAD_MECANICO;
        default:
          return Gtc45Classification.SEGURIDAD_LOCATIVO;
      }
    };

    const generated: Omit<Gtc45RiskEntry, 'id'>[] = criticalAndDeficient.map(
      (item) => {
        const ch = chapters.find((c) => c.id === item.chapterId);
        return {
          process: 'Diagnóstico SENA',
          zone: ch?.title ?? 'Instalaciones Gastrobar',
          activity: `Hallazgo ${item.id} · ${item.criterion}`,
          task: item.howToObserve,
          routine: true,
          hazardDescription: item.observations
            ? `${item.criterion} — Observación SENA: ${item.observations}`
            : item.criterion,
          classification: mapClassification(item.chapterId),
          possibleEffects:
            item.isCriticalFlag || item.score === 1
              ? 'Accidente grave, emergencia o incumplimiento crítico SST'
              : 'Incidente operativo o deterioro progresivo de seguridad',
          controlSource: 'Pendiente intervención desde Diagnóstico SENA',
          controlMedium: 'Señalización y adecuación en curso',
          controlIndividual: 'EPP y capacitación según área',
          nd: item.score === 1 ? 10 : 6,
          ne: 3,
          nc: item.isCriticalFlag ? 60 : 25,
          exposedCount: 5,
          worstConsequence: 'Lesión incapacitante o sanción normativa',
          legalRequirement: true,
          elimination: 'Evaluar eliminación de condición insegura en sitio',
          substitution: 'Reemplazo por elemento o procedimiento seguro',
          engineeringControls: 'Adecuación física / guarda / ventilación / señalética',
          adminControls: `Cierre de hallazgo SENA ${item.id} en Plan Anual`,
          epp: 'EPP certificado correspondiente al peligro detectado',
        };
      }
    );

    const added = onPushFindingsToGtc45(generated);
    setSyncNotice(
      added > 0
        ? `Se incorporaron ${added} riesgos prioritarios a la Matriz GTC 45 a partir de los criterios con puntaje 1 o críticos.`
        : 'Los hallazgos críticos del diagnóstico ya se encuentran articulados en la Matriz GTC 45.'
    );
  };

  const filteredChapters = useMemo(() => {
    return chapters.filter(
      (ch) => selectedChapterFilter === 'ALL' || ch.id === selectedChapterFilter
    );
  }, [chapters, selectedChapterFilter]);

  const matchesFilters = (item: ObservationalCriterion) => {
    if (
      priorityFilter === 'LOW_SCORE' &&
      item.score !== 1 &&
      item.score !== 2
    ) {
      return false;
    }
    if (priorityFilter === 'CRITICAL_ONLY' && !item.isCriticalFlag) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        item.id.toLowerCase().includes(q) ||
        item.criterion.toLowerCase().includes(q) ||
        item.howToObserve.toLowerCase().includes(q) ||
        item.observations.toLowerCase().includes(q)
      );
    }
    return true;
  };

  const handleOpenChapterInInstrument = (chapterId: number) => {
    setSelectedChapterFilter(chapterId);
    onNavigate('diagnostico-instrumento');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-orange-700">
              <ClipboardCheck className="h-4 w-4" />
              <span>{metadata.institutionHeader}</span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-600">{metadata.programName}</span>
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-zinc-900">
              Instrumento SST · Diagnóstico Observacional ({metadata.companyName})
            </h2>
            <p className="mt-1 text-sm text-zinc-600 max-w-3xl">
              Evaluación por observación directa de los 11 capítulos y 34 bloques de condiciones de seguridad, infraestructura, higiene y emergencias, articulada con la Matriz GTC 45 y el Plan Anual de Trabajo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 whitespace-nowrap"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Descargar en Excel (.xlsx)</span>
            </button>
            <a
              href="/assets/aistudio/INSTRUMENTO_SST.xlsx_-_Diagn_stico_Observacional_64425dbc.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
            >
              <span>PDF Original</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Sub-view Switcher & Module Articulation Strip */}
        <div className="mt-5 flex flex-col gap-3 border-t border-zinc-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('diagnostico-resumen')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                subView === 'diagnostico-resumen'
                  ? 'bg-orange-600 text-white'
                  : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              Resumen Ejecutivo e Índices
            </button>
            <button
              type="button"
              onClick={() => onNavigate('diagnostico-instrumento')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                subView === 'diagnostico-instrumento'
                  ? 'bg-orange-600 text-white'
                  : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              Instrumento Completo (11 Capítulos)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleArticulateAnnualPlan}
              className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-100 whitespace-nowrap"
            >
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Articular con Plan Anual</span>
            </button>
            <button
              type="button"
              onClick={handleArticulateGtc45}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Nutrir Matriz GTC 45</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sheets-sync')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              <span>Google Sheets</span>
            </button>
          </div>
        </div>

        {syncNotice && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>{syncNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              className="text-emerald-700 font-semibold hover:underline"
            >
              Cerrar
            </button>
          </div>
        )}
      </section>

      {/* 4-Column KPI Summary Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="text-xs font-medium text-zinc-500">
            Índice Global del Diagnóstico
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-zinc-900">
              {global.percentage ?? 0}%
            </span>
            <span
              className={`text-xs font-bold ${categoryTextClass(
                global.category
              )}`}
            >
              {global.category}
            </span>
          </div>
          <div className="mt-2 font-mono text-xs text-zinc-500 tabular-nums">
            Puntaje: {global.obtainedPoints} / {global.maxPoints} ({global.applicableCount} criterios aplicables)
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="text-xs font-medium text-zinc-500">
            Capítulos en Estado CRÍTICO
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-700">
            {criticalChaptersCount} / {chapters.length}
          </div>
          <div className="mt-2 text-xs text-zinc-500">
            Incluye regla de criticidad (criterios «Sí» con 1 o 2)
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="text-xs font-medium text-zinc-500">
            Capítulos en Estado DEFICIENTE
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-orange-700">
            {deficientChaptersCount} / {chapters.length}
          </div>
          <div className="mt-2 text-xs text-zinc-500">
            Requieren acción, responsable y fecha en plan de trabajo
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="text-xs font-medium text-zinc-500">
            Criterios Prioritarios (Puntaje 1 y 2)
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {lowScoreItems.length} hallazgos
          </div>
          <div className="mt-2 font-mono text-xs text-zinc-500 tabular-nums">
            Críticos (1): {lowScoreItems.filter((i) => i.score === 1).length} · Deficientes (2):{' '}
            {lowScoreItems.filter((i) => i.score === 2).length}
          </div>
        </div>
      </section>

      {subView === 'diagnostico-resumen' ? (
        <>
          {/* Datos Complementarios de la Empresa & Regla SENA */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-5 rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Ficha Técnica y Datos Complementarios
                </h3>
                <p className="text-xs text-zinc-500">
                  Información institucional del instrumento SENA (editable y exportable a Excel)
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">
                    Nombre de la Empresa
                  </label>
                  <input
                    type="text"
                    value={metadata.companyName}
                    onChange={(e) =>
                      onUpdateMetadata({ ...metadata, companyName: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-semibold text-zinc-700 mb-1">
                      Responsable de Diligenciamiento
                    </label>
                    <input
                      type="text"
                      value={metadata.responsible}
                      onChange={(e) =>
                        onUpdateMetadata({ ...metadata, responsible: e.target.value })
                      }
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-zinc-900 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-700 mb-1">
                      Fecha de Inspección
                    </label>
                    <input
                      type="date"
                      value={metadata.inspectionDate}
                      onChange={(e) =>
                        onUpdateMetadata({
                          ...metadata,
                          inspectionDate: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-zinc-900 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">
                    Alcance de Inspección (Área o Proceso)
                  </label>
                  <input
                    type="text"
                    value={metadata.scope}
                    onChange={(e) =>
                      onUpdateMetadata({ ...metadata, scope: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">
                    Actividad Económica / Clase de Riesgo ARL
                  </label>
                  <input
                    type="text"
                    value={metadata.economicActivityAndArl}
                    onChange={(e) =>
                      onUpdateMetadata({
                        ...metadata,
                        economicActivityAndArl: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">
                    N.° de Trabajadores (Directos / Contratistas / Visitantes)
                  </label>
                  <input
                    type="text"
                    value={metadata.workersSummary}
                    onChange={(e) =>
                      onUpdateMetadata({
                        ...metadata,
                        workersSummary: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">
                    Sedes, Turnos y Horarios de Trabajo
                  </label>
                  <input
                    type="text"
                    value={metadata.sitesAndShifts}
                    onChange={(e) =>
                      onUpdateMetadata({
                        ...metadata,
                        sitesAndShifts: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 11-Chapter Score Breakdown */}
            <div className="xl:col-span-7 rounded-xl border border-zinc-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-5 py-4">
                <div>
                  <h3 className="font-display text-base font-bold text-zinc-900">
                    Resultados Consolidados por Capítulo (1 al 11)
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Haz clic en cualquier capítulo para inspeccionar o editar sus bloques y criterios
                  </p>
                </div>
              </div>

              <div className="divide-y divide-zinc-100">
                {chapterSummaries.map(({ chapter, summary }) => (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => handleOpenChapterInInstrument(chapter.id)}
                    className="w-full px-5 py-3.5 text-left hover:bg-zinc-50 transition-colors flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-zinc-900">
                          {chapter.title}
                        </span>
                        <span
                          className={`font-mono font-bold tabular-nums ${categoryTextClass(
                            summary.category
                          )}`}
                        >
                          {summary.percentage ?? 0}% · {summary.category}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-sm bg-zinc-100 overflow-hidden">
                        <div
                          className={`h-full ${categoryBarClass(summary.category)}`}
                          style={{ width: `${summary.percentage ?? 0}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 font-mono tabular-nums">
                        <span>
                          Puntaje: {summary.obtainedPoints} de {summary.maxPoints} ({summary.applicableCount} aplicables)
                        </span>
                        {summary.hasCriticalBreach && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans font-semibold text-red-700">
                              Regla criticidad activa (criterio «Sí» en 1 o 2)
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Priority Findings Table + Reference Scale */}
          <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-200 px-5 py-4">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Hallazgos Prioritarios del Diagnóstico (Puntaje 1 Crítico y 2 Deficiente)
                </h3>
                <p className="text-xs text-zinc-500">
                  Observaciones reales registradas en {metadata.companyName} para cierre en Plan Anual y GTC 45
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-red-700 tabular-nums">
                {lowScoreItems.length} criterios por intervenir
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-xs">
                <thead className="bg-zinc-50 text-zinc-700 border-b border-zinc-200">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-bold">#</th>
                    <th className="px-4 py-2.5 text-left font-bold">Bloque</th>
                    <th className="px-4 py-2.5 text-left font-bold">Criterio</th>
                    <th className="px-4 py-2.5 text-center font-bold">Puntaje</th>
                    <th className="px-4 py-2.5 text-center font-bold">¿Crítico?</th>
                    <th className="px-4 py-2.5 text-left font-bold">
                      Observación de Inspección
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {lowScoreItems.map((item) => {
                    const blk = blocks.find((b) => b.id === item.blockId);
                    return (
                      <tr key={item.id} className="hover:bg-zinc-50">
                        <td className="px-4 py-2.5 font-mono font-bold text-zinc-900 whitespace-nowrap">
                          {item.id}
                        </td>
                        <td className="px-4 py-2.5 text-zinc-700 font-medium whitespace-nowrap">
                          {blk?.title ?? item.blockId}
                        </td>
                        <td className="px-4 py-2.5 text-zinc-900 max-w-xs">
                          {item.criterion}
                        </td>
                        <td
                          className={`px-4 py-2.5 text-center font-mono font-bold tabular-nums ${
                            item.score === 1 ? 'text-red-700' : 'text-orange-700'
                          }`}
                        >
                          {item.score}
                        </td>
                        <td className="px-4 py-2.5 text-center font-semibold">
                          {item.isCriticalFlag ? (
                            <span className="text-red-700">Sí</span>
                          ) : (
                            <span className="text-zinc-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-zinc-600 max-w-md">
                          {item.observations || 'Requiere verificación y control en sitio'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Scale Reference */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5">
            <h3 className="font-display text-sm font-bold text-zinc-900 mb-3">
              Interpretación del Índice y Regla de Criticidad SENA
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                <div className="font-bold text-emerald-800 font-mono">
                  &ge; 85% · ADECUADO
                </div>
                <div className="mt-1 text-zinc-700">
                  Mantener los controles y verificar periódicamente.
                </div>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                <div className="font-bold text-amber-800 font-mono">
                  70% – 84% · ACEPTABLE
                </div>
                <div className="mt-1 text-zinc-700">
                  Mejoras menores; programarlas en el plan de trabajo.
                </div>
              </div>
              <div className="rounded-lg border border-orange-200 bg-orange-50/60 p-3">
                <div className="font-bold text-orange-800 font-mono">
                  50% – 69% · DEFICIENTE
                </div>
                <div className="mt-1 text-zinc-700">
                  Requiere intervención: definir acción, responsable y fecha en el plan de acción.
                </div>
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-3">
                <div className="font-bold text-red-800 font-mono">
                  &lt; 50% o Regla · CRÍTICO
                </div>
                <div className="mt-1 text-zinc-700">
                  Acción inmediata. Criterio marcado «Sí» con puntaje 1 o 2 reporta el bloque y capítulo CRÍTICO.
                </div>
              </div>
            </div>
          </section>
        </>
      ) : (
        /* Sub-view: Instrumento Completo (11 Capítulos interactivos) */
        <section className="space-y-5">
          {/* Filters Bar */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <Filter className="h-4 w-4 text-orange-600 shrink-0" />
                <select
                  value={
                    selectedChapterFilter === 'ALL'
                      ? 'ALL'
                      : String(selectedChapterFilter)
                  }
                  onChange={(e) =>
                    setSelectedChapterFilter(
                      e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                    )
                  }
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 focus:border-orange-500 focus:outline-none"
                >
                  <option value="ALL">Todos los Capítulos (1 al 11)</option>
                  {chapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title}
                    </option>
                  ))}
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(
                      e.target.value as 'ALL' | 'LOW_SCORE' | 'CRITICAL_ONLY'
                    )
                  }
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 focus:border-orange-500 focus:outline-none"
                >
                  <option value="ALL">Todos los criterios</option>
                  <option value="LOW_SCORE">
                    Solo Críticos y Deficientes (Puntaje 1 o 2)
                  </option>
                  <option value="CRITICAL_ONLY">
                    Solo marcados «¿Crítico? = Sí»
                  </option>
                </select>
              </div>

              <div className="relative w-full lg:w-80">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por código (#), criterio u observación..."
                  className="w-full rounded-lg border border-zinc-300 bg-white pl-8 pr-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Chapters -> Blocks -> Criteria */}
          {filteredChapters.map((chapter) => {
            const chBlocks = blocks.filter((b) => b.chapterId === chapter.id);
            const chAllItems = criteria.filter((c) => c.chapterId === chapter.id);
            const chVisibleItems = chAllItems.filter(matchesFilters);
            if (chVisibleItems.length === 0) return null;

            const chEval = evaluateCriteriaGroup(chAllItems);

            return (
              <div
                key={chapter.id}
                className="rounded-xl border border-zinc-200 bg-white overflow-hidden"
              >
                {/* Chapter Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-zinc-900 px-5 py-3.5 text-white">
                  <div className="font-display text-sm sm:text-base font-bold">
                    {chapter.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                    <span className="text-zinc-300">
                      Puntaje: {chEval.obtainedPoints} / {chEval.maxPoints} ({chEval.applicableCount} aplicables)
                    </span>
                    <span className="font-bold text-orange-300">
                      {chEval.percentage !== null ? `${chEval.percentage}%` : 'Sin calificar'} ·{' '}
                      {chEval.category}
                    </span>
                  </div>
                </div>

                {/* Blocks inside Chapter */}
                <div className="divide-y divide-zinc-200">
                  {chBlocks.map((blk) => {
                    const blkAllItems = criteria.filter((c) => c.blockId === blk.id);
                    const blkVisibleItems = blkAllItems.filter(matchesFilters);
                    if (blkVisibleItems.length === 0) return null;

                    const blkEval = evaluateCriteriaGroup(blkAllItems);

                    return (
                      <div key={blk.id}>
                        <div
                          className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-2.5 border-b border-zinc-200 ${categoryRowBg(
                            blkEval.category
                          )}`}
                        >
                          <div className="text-xs font-bold text-zinc-900">
                            {blk.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                            <span className="text-zinc-600">
                              {blkEval.applicableCount > 0
                                ? `${blkEval.obtainedPoints}/${blkEval.maxPoints} (${blkEval.applicableCount} aplic.)`
                                : 'Sin calificar'}
                            </span>
                            <span
                              className={`font-bold ${categoryTextClass(
                                blkEval.category
                              )}`}
                            >
                              {blkEval.percentage !== null
                                ? `${blkEval.percentage}%`
                                : '—'}{' '}
                              · {blkEval.category}
                            </span>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="min-w-full border-collapse text-xs">
                            <thead className="bg-zinc-50 text-zinc-600 border-b border-zinc-200">
                              <tr>
                                <th className="px-3 py-2 text-left font-bold w-16">
                                  #
                                </th>
                                <th className="px-3 py-2 text-left font-bold min-w-[220px]">
                                  Criterio
                                </th>
                                <th className="px-3 py-2 text-left font-bold min-w-[220px]">
                                  ¿Cómo observarlo?
                                </th>
                                <th className="px-3 py-2 text-center font-bold whitespace-nowrap">
                                  Calificación (1 · 2 · 3 · 4 · NA)
                                </th>
                                <th className="px-3 py-2 text-left font-bold min-w-[240px]">
                                  Observaciones
                                </th>
                                <th className="px-3 py-2 text-center font-bold w-16">
                                  Puntaje
                                </th>
                                <th className="px-3 py-2 text-center font-bold w-20">
                                  ¿Crítico?
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100">
                              {blkVisibleItems.map((item) => {
                                const scoreOptions: ObservationalScore[] = [
                                  1,
                                  2,
                                  3,
                                  4,
                                  'NA',
                                ];
                                return (
                                  <tr key={item.id} className="hover:bg-zinc-50/70">
                                    <td className="px-3 py-2.5 font-mono font-bold text-zinc-900 align-top">
                                      {item.id}
                                    </td>
                                    <td className="px-3 py-2.5 text-zinc-900 font-medium align-top">
                                      {item.criterion}
                                    </td>
                                    <td className="px-3 py-2.5 text-zinc-600 align-top">
                                      {item.howToObserve}
                                    </td>
                                    <td className="px-3 py-2.5 align-top">
                                      <div className="flex items-center justify-center gap-1">
                                        {scoreOptions.map((opt) => {
                                          const active = item.score === opt;
                                          return (
                                            <button
                                              key={String(opt)}
                                              type="button"
                                              onClick={() =>
                                                onUpdateCriterion({
                                                  ...item,
                                                  score: opt,
                                                })
                                              }
                                              className={`h-7 min-w-[28px] rounded-md border px-1.5 font-mono text-[11px] font-bold transition-colors ${
                                                active
                                                  ? opt === 1
                                                    ? 'border-red-700 bg-red-700 text-white'
                                                    : opt === 2
                                                      ? 'border-orange-600 bg-orange-600 text-white'
                                                      : opt === 'NA'
                                                        ? 'border-zinc-700 bg-zinc-700 text-white'
                                                        : 'border-emerald-700 bg-emerald-700 text-white'
                                                  : 'border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100'
                                              }`}
                                            >
                                              {opt}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </td>
                                    <td className="px-3 py-2.5 align-top">
                                      <input
                                        type="text"
                                        value={item.observations}
                                        onChange={(e) =>
                                          onUpdateCriterion({
                                            ...item,
                                            observations: e.target.value,
                                          })
                                        }
                                        placeholder="Registrar observación directa..."
                                        className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs text-zinc-800 focus:border-orange-500 focus:outline-none"
                                      />
                                    </td>
                                    <td className="px-3 py-2.5 text-center font-mono font-bold tabular-nums align-top text-zinc-900">
                                      {item.score === 'NA' ? '—' : item.score}
                                    </td>
                                    <td className="px-3 py-2.5 text-center align-top">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateCriterion({
                                            ...item,
                                            isCriticalFlag: !item.isCriticalFlag,
                                          })
                                        }
                                        className={`rounded-md border px-2 py-1 text-[11px] font-bold transition-colors ${
                                          item.isCriticalFlag
                                            ? 'border-red-300 bg-red-50 text-red-700'
                                            : 'border-zinc-200 bg-white text-zinc-400 hover:text-zinc-700'
                                        }`}
                                      >
                                        {item.isCriticalFlag ? 'Sí' : 'No'}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};

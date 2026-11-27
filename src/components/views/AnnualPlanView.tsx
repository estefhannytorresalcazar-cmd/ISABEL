import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarRange,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderOpen,
  Paperclip,
  Plus,
  Search,
  Target,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  AnnualPlanActivity,
  AnnualPlanActivityStatus,
  AnnualPlanEvidence,
  AnnualPlanEvidenceType,
  AnnualPlanObjective,
  NavSectionId,
  OrgChartRole,
} from '../../types/gastrobar';

interface AnnualPlanViewProps {
  subView: 'plan-anual-matriz' | 'plan-anual-cronograma';
  objectives: AnnualPlanObjective[];
  activities: AnnualPlanActivity[];
  orgRoles: OrgChartRole[];
  companyName: string;
  nit: string;
  onNavigate: (section: NavSectionId) => void;
  onAddObjective: (obj: Omit<AnnualPlanObjective, 'id'>) => void;
  onDeleteObjective: (id: string) => void;
  onAddActivity: (act: Omit<AnnualPlanActivity, 'id'>) => void;
  onUpdateActivity: (act: AnnualPlanActivity) => void;
  onDeleteActivity: (id: string) => void;
}

const MONTHS_SHORT = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

const PHVA_PHASES: AnnualPlanActivity['phvaPhase'][] = [
  'Planear',
  'Hacer',
  'Verificar',
  'Actuar',
];

const EVIDENCE_TYPES: AnnualPlanEvidenceType[] = [
  'Acta / Lista de Asistencia',
  'Registro Fotográfico',
  'Informe Técnico',
  'Certificado / Factura',
  'Documento Firmado',
];

function formatCop(amount: number): string {
  return `$${Math.round(amount).toLocaleString('es-CO')}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadFormalAnnualPlanHtml(params: {
  year: number;
  companyName: string;
  nit: string;
  objectives: AnnualPlanObjective[];
  activities: AnnualPlanActivity[];
}) {
  const { year, companyName, nit, objectives, activities } = params;
  const totalAssigned = activities.reduce((s, a) => s + a.budgetAssigned, 0);
  const totalExecuted = activities.reduce((s, a) => s + a.budgetExecuted, 0);
  const avgProg =
    activities.length > 0
      ? Math.round(activities.reduce((s, a) => s + a.progressPercent, 0) / activities.length)
      : 0;

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Plan Anual de Trabajo SG-SST ${year} - ${escapeHtml(companyName)}</title>
  <style>
    @page { size: landscape; margin: 14mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #18181b; margin: 24px; line-height: 1.45; }
    .ctrl { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 12px; }
    .ctrl td { border: 1.5px solid #27272a; padding: 8px 10px; }
    .brand { width: 25%; text-align: center; font-weight: 800; color: #b91c1c; background: #fff7ed; }
    .title { width: 50%; text-align: center; font-weight: 800; font-size: 14px; }
    .meta { width: 25%; font-size: 11px; }
    table.grid { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 12px; }
    table.grid th, table.grid td { border: 1px solid #d4d4d8; padding: 6px 8px; text-align: left; vertical-align: top; }
    table.grid th { background: #ea580c; color: #fff; font-weight: 700; }
    h2 { font-size: 14px; color: #9a3412; margin-top: 18px; margin-bottom: 6px; }
  </style>
</head>
<body>
  <table class="ctrl">
    <tr>
      <td class="brand">${escapeHtml(companyName)}<br/><span style="font-size:11px;color:#52525b;">NIT ${escapeHtml(nit)}</span></td>
      <td class="title">PLAN ANUAL DE TRABAJO DEL SG-SST · VIGENCIA ${year}</td>
      <td class="meta"><strong>Código:</strong> FOR-SST-PAT-01<br/><strong>Cumplimiento Global:</strong> ${avgProg}%<br/><strong>Presupuesto:</strong> ${formatCop(totalExecuted)} / ${formatCop(totalAssigned)}</td>
    </tr>
  </table>
  <h2>1. Objetivos y Metas de la Vigencia ${year}</h2>
  <table class="grid">
    <thead><tr><th>Código</th><th>Objetivo SG-SST</th><th>Meta</th><th>Indicador</th><th>Meta %</th></tr></thead>
    <tbody>
      ${objectives
        .map(
          (o) =>
            `<tr><td>${escapeHtml(o.code)}</td><td>${escapeHtml(o.objective)}</td><td>${escapeHtml(o.goal)}</td><td>${escapeHtml(o.indicatorName)}</td><td>${o.targetPercent}%</td></tr>`
        )
        .join('')}
    </tbody>
  </table>
  <h2>2. Cronograma de Actividades, Recursos, Presupuesto y Seguimiento</h2>
  <table class="grid">
    <thead><tr><th>Código</th><th>PHVA</th><th>Actividad y Meta</th><th>Responsable</th><th>Recursos</th><th>Presupuesto</th><th>Meses</th><th>Fecha</th><th>Avance</th><th>Evidencias</th></tr></thead>
    <tbody>
      ${activities
        .map(
          (a) =>
            `<tr><td>${escapeHtml(a.code)}</td><td>${escapeHtml(a.phvaPhase)}</td><td><strong>${escapeHtml(a.activityName)}</strong><br/>${escapeHtml(a.goalTarget)}</td><td>${escapeHtml(a.responsible)}</td><td>${escapeHtml(a.resources)}</td><td>Asig: ${formatCop(a.budgetAssigned)}<br/>Ejec: ${formatCop(a.budgetExecuted)}</td><td>${a.scheduledMonths.map((m) => MONTHS_SHORT[m - 1]).join(', ')}</td><td>${escapeHtml(a.plannedDate)}</td><td>${a.progressPercent}% (${escapeHtml(a.status)})</td><td>${a.evidences.length} soporte(s)</td></tr>`
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `plan-anual-trabajo-sst-${year}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AnnualPlanView: React.FC<AnnualPlanViewProps> = ({
  subView,
  objectives,
  activities,
  orgRoles,
  companyName,
  nit,
  onNavigate,
  onAddObjective,
  onDeleteObjective,
  onAddActivity,
  onUpdateActivity,
  onDeleteActivity,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [searchTerm, setSearchTerm] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<'Todas' | AnnualPlanActivity['phvaPhase']>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todos' | AnnualPlanActivityStatus>('Todos');
  const [objectiveFilter, setObjectiveFilter] = useState<string>('Todos');

  // Objective modal
  const [showObjForm, setShowObjForm] = useState(false);
  const [objCode, setObjCode] = useState('OBJ-SST-05');
  const [objTitle, setObjTitle] = useState('');
  const [objGoal, setObjGoal] = useState('');
  const [objIndicator, setObjIndicator] = useState('');
  const [objTargetPct, setObjTargetPct] = useState(95);

  // New activity modal
  const [showNewActModal, setShowNewActModal] = useState(false);
  const [actObjId, setActObjId] = useState<string>(objectives[0]?.id ?? '');
  const [actPhase, setActPhase] = useState<AnnualPlanActivity['phvaPhase']>('Hacer');
  const [actName, setActName] = useState('');
  const [actGoal, setActGoal] = useState('');
  const [actResp, setActResp] = useState(orgRoles[0]?.title ?? 'Responsable SG-SST');
  const [actResources, setActResources] = useState('Humanos, Técnicos y Financieros');
  const [actBudgetAssigned, setActBudgetAssigned] = useState(500000);
  const [actScheduledMonths, setActScheduledMonths] = useState<number[]>([3, 6]);
  const [actPlannedDate, setActPlannedDate] = useState('2026-06-30');
  const [actObs, setActObs] = useState('');

  // Follow-up & Evidence Modal
  const [activeActId, setActiveActId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<AnnualPlanActivityStatus>('En Ejecución');
  const [draftProgress, setDraftProgress] = useState(50);
  const [draftBudgetExec, setDraftBudgetExec] = useState(0);
  const [draftExecDate, setDraftExecDate] = useState('');
  const [draftObs, setDraftObs] = useState('');

  // New evidence form inside active activity modal (or quick add in repository)
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<AnnualPlanEvidenceType>('Acta / Lista de Asistencia');
  const [evRef, setEvRef] = useState('');
  const [evDate, setEvDate] = useState(new Date().toISOString().slice(0, 10));
  const [evFileName, setEvFileName] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [repoTargetActId, setRepoTargetActId] = useState<string>(activities[0]?.id ?? '');

  const availableYears = Array.from(
    new Set([2025, 2026, 2027, ...objectives.map((o) => o.year), ...activities.map((a) => a.year)])
  ).sort();

  const yearObjectives = objectives.filter((o) => o.year === selectedYear);
  const yearActivities = activities.filter((a) => a.year === selectedYear);
  const activeActivity = activities.find((a) => a.id === activeActId) ?? null;

  const avgProgress =
    yearActivities.length > 0
      ? Math.round(
          yearActivities.reduce((sum, a) => sum + a.progressPercent, 0) / yearActivities.length
        )
      : 0;
  const executedCount = yearActivities.filter((a) => a.status === 'Ejecutada').length;
  const overdueCount = yearActivities.filter((a) => a.status === 'Atrasada').length;
  const totalAssigned = yearActivities.reduce((sum, a) => sum + a.budgetAssigned, 0);
  const totalExecuted = yearActivities.reduce((sum, a) => sum + a.budgetExecuted, 0);
  const budgetPct = totalAssigned > 0 ? Math.round((totalExecuted / totalAssigned) * 100) : 0;
  const totalEvidences = yearActivities.reduce((sum, a) => sum + a.evidences.length, 0);

  const filteredActivities = yearActivities.filter((a) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      a.activityName.toLowerCase().includes(q) ||
      a.code.toLowerCase().includes(q) ||
      a.responsible.toLowerCase().includes(q) ||
      a.goalTarget.toLowerCase().includes(q);
    const matchesPhase = phaseFilter === 'Todas' || a.phvaPhase === phaseFilter;
    const matchesStatus = statusFilter === 'Todos' || a.status === statusFilter;
    const matchesObj = objectiveFilter === 'Todos' || a.objectiveId === objectiveFilter;
    return matchesSearch && matchesPhase && matchesStatus && matchesObj;
  });

  const downloadCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = [
      'Vigencia',
      'Código',
      'Fase PHVA',
      'Objetivo Vinculado',
      'Actividad',
      'Meta',
      'Responsable',
      'Recursos',
      'Presupuesto Asignado',
      'Presupuesto Ejecutado',
      'Meses Programados',
      'Meses Ejecutados',
      'Fecha Planeada',
      'Fecha Ejecución Real',
      'Avance %',
      'Estado',
      'Evidencias',
    ];
    const rows = yearActivities.map((a) => {
      const obj = objectives.find((o) => o.id === a.objectiveId);
      return [
        a.year,
        a.code,
        a.phvaPhase,
        obj ? `${obj.code} - ${obj.objective}` : 'Sin objetivo',
        a.activityName,
        a.goalTarget,
        a.responsible,
        a.resources,
        a.budgetAssigned,
        a.budgetExecuted,
        a.scheduledMonths.map((m) => MONTHS_SHORT[m - 1]).join(', '),
        a.executedMonths.map((m) => MONTHS_SHORT[m - 1]).join(', '),
        a.plannedDate,
        a.executionDate || '-',
        a.progressPercent,
        a.status,
        a.evidences.map((e) => `${e.referenceCode}: ${e.title}`).join(' | ') || 'Sin evidencias',
      ];
    });
    const csv =
      '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plan-anual-trabajo-sst-${selectedYear}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const openActivityModal = (act: AnnualPlanActivity) => {
    setActiveActId(act.id);
    setDraftStatus(act.status);
    setDraftProgress(act.progressPercent);
    setDraftBudgetExec(act.budgetExecuted);
    setDraftExecDate(act.executionDate ?? '');
    setDraftObs(act.observations);
    setEvTitle('');
    setEvRef(`EVID-${act.code}`);
    setEvFileName('');
    setEvNotes('');
  };

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeActivity) return;
    const finalStatus: AnnualPlanActivityStatus =
      draftProgress >= 100 ? 'Ejecutada' : draftStatus;
    const finalProgress = finalStatus === 'Ejecutada' ? 100 : draftProgress;

    onUpdateActivity({
      ...activeActivity,
      status: finalStatus,
      progressPercent: finalProgress,
      budgetExecuted: Math.max(0, draftBudgetExec),
      executionDate:
        finalStatus === 'Ejecutada'
          ? draftExecDate || new Date().toISOString().slice(0, 10)
          : draftExecDate || undefined,
      executedMonths:
        finalStatus === 'Ejecutada' && activeActivity.executedMonths.length === 0
          ? [...activeActivity.scheduledMonths]
          : activeActivity.executedMonths,
      observations: draftObs.trim() || activeActivity.observations,
    });
    setActiveActId(null);
  };

  const handleAddEvidenceToActivity = (targetAct: AnnualPlanActivity, e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    const newEv: AnnualPlanEvidence = {
      id: `ev-${Date.now()}`,
      title: evTitle.trim(),
      evidenceType: evType,
      referenceCode: evRef.trim() || `EVID-${targetAct.code}`,
      registeredDate: evDate,
      fileName: evFileName.trim() || undefined,
      notes: evNotes.trim() || 'Soporte documental adjunto al Plan Anual de Trabajo.',
    };
    onUpdateActivity({
      ...targetAct,
      evidences: [newEv, ...targetAct.evidences],
    });
    setEvTitle('');
    setEvRef('');
    setEvFileName('');
    setEvNotes('');
  };

  const handleRemoveEvidence = (act: AnnualPlanActivity, evId: string) => {
    onUpdateActivity({
      ...act,
      evidences: act.evidences.filter((e) => e.id !== evId),
    });
  };

  const handleToggleMonthExecuted = (act: AnnualPlanActivity, monthNum: number) => {
    const isExecuted = act.executedMonths.includes(monthNum);
    const nextExecuted = isExecuted
      ? act.executedMonths.filter((m) => m !== monthNum)
      : [...act.executedMonths, monthNum].sort((a, b) => a - b);

    const schedCount = Math.max(1, act.scheduledMonths.length);
    const nextProgress = Math.min(
      100,
      Math.round((nextExecuted.length / schedCount) * 100)
    );
    const nextStatus: AnnualPlanActivityStatus =
      nextProgress >= 100
        ? 'Ejecutada'
        : nextExecuted.length > 0
          ? 'En Ejecución'
          : act.status === 'Atrasada'
            ? 'Atrasada'
            : 'Programada';

    onUpdateActivity({
      ...act,
      executedMonths: nextExecuted,
      progressPercent: nextProgress,
      status: nextStatus,
      executionDate:
        nextStatus === 'Ejecutada'
          ? act.executionDate || new Date().toISOString().slice(0, 10)
          : act.executionDate,
    });
  };

  const handleAddObjSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!objTitle.trim() || !objGoal.trim()) return;
    onAddObjective({
      year: selectedYear,
      code: objCode.trim() || `OBJ-SST-${yearObjectives.length + 1}`,
      objective: objTitle.trim(),
      goal: objGoal.trim(),
      indicatorName: objIndicator.trim() || '% Cumplimiento del Objetivo',
      targetPercent: Math.min(100, Math.max(1, objTargetPct)),
    });
    setObjTitle('');
    setObjGoal('');
    setObjIndicator('');
    setShowObjForm(false);
  };

  const handleCreateActivitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actName.trim()) return;
    const nextNum = yearActivities.length + 1;
    onAddActivity({
      year: selectedYear,
      code: `PAT-${selectedYear}-${String(nextNum).padStart(2, '0')}`,
      objectiveId: actObjId || yearObjectives[0]?.id || '',
      phvaPhase: actPhase,
      activityName: actName.trim(),
      goalTarget: actGoal.trim() || '100% cumplimiento programado en vigencia.',
      responsible: actResp.trim() || 'Responsable SG-SST',
      resources: actResources.trim() || 'Humanos y Técnicos',
      budgetAssigned: Math.max(0, actBudgetAssigned),
      budgetExecuted: 0,
      scheduledMonths: actScheduledMonths.length > 0 ? actScheduledMonths : [6],
      executedMonths: [],
      plannedDate: actPlannedDate,
      progressPercent: 0,
      status: 'Programada',
      evidences: [],
      observations: actObs.trim() || 'Actividad programada en el Plan Anual de Trabajo.',
    });
    setActName('');
    setActGoal('');
    setActObs('');
    setShowNewActModal(false);
  };

  const renderTopControls = () => (
    <div className="rounded-xl border border-zinc-200 bg-white p-2.5 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onNavigate('plan-anual-matriz')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            subView === 'plan-anual-matriz'
              ? 'bg-orange-600 text-white shadow-sm'
              : 'bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          1. Objetivos, Presupuesto y Seguimiento
        </button>
        <button
          type="button"
          onClick={() => onNavigate('plan-anual-cronograma')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            subView === 'plan-anual-cronograma'
              ? 'bg-orange-600 text-white shadow-sm'
              : 'bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          2. Cronograma Gantt y Evidencias
        </button>
      </div>

      <div className="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-lg">
        <span className="px-2 text-[11px] font-semibold text-zinc-500">Vigencia:</span>
        {availableYears.map((yr) => (
          <button
            key={yr}
            type="button"
            onClick={() => {
              setSelectedYear(yr);
              setObjectiveFilter('Todos');
            }}
            className={`px-3 py-1 rounded-md font-mono tabular-nums text-xs font-bold transition-colors ${
              selectedYear === yr
                ? 'bg-white text-orange-700 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {yr}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {renderTopControls()}

      {/* Hero Header */}
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-orange-100">
              Decreto 1072 de 2015 (Art. 2.2.4.6.8) · Vigencia {selectedYear}
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold">
              Plan Anual de Trabajo del SG-SST
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-orange-50">
              Administra objetivos, metas, actividades, responsables, recursos, presupuesto, cronogramas mensuales y evidencias de cumplimiento por vigencia.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFormalAnnualPlanHtml({
                  year: selectedYear,
                  companyName,
                  nit,
                  objectives: yearObjectives,
                  activities: yearActivities,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-800 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-red-900 whitespace-nowrap"
            >
              <FileText className="h-4 w-4" />
              <span>Formato Formal (.HTML)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActObjId(yearObjectives[0]?.id ?? '');
                setActPlannedDate(`${selectedYear}-06-30`);
                setShowNewActModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-orange-700 hover:bg-orange-50 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva Actividad</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Cumplimiento Vigencia {selectedYear}</span>
            <Target className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-zinc-900">
            {avgProgress}%
          </div>
          <div className="mt-2 h-1.5 w-full rounded-sm bg-zinc-100 overflow-hidden">
            <div className="h-full bg-orange-600" style={{ width: `${avgProgress}%` }} />
          </div>
          <div className="mt-1.5 text-xs text-zinc-500 font-mono tabular-nums">
            {executedCount}/{yearActivities.length} actividades ejecutadas
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Presupuesto Asignado</span>
            <Wallet className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-zinc-900">
            {formatCop(totalAssigned)}
          </div>
          <div className="mt-2 text-xs text-zinc-500">
            Recursos financieros SG-SST {selectedYear}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Presupuesto Ejecutado</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-orange-700">
            {formatCop(totalExecuted)}
          </div>
          <div className="mt-2 text-xs text-zinc-500 font-mono tabular-nums">
            {budgetPct}% del presupuesto ejecutado
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Evidencias y Alertas</span>
            <Paperclip className="h-4 w-4 text-red-700" />
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-zinc-900">
            {totalEvidences} soportes
          </div>
          <div
            className={`mt-2 text-xs font-semibold ${
              overdueCount > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {overdueCount > 0
              ? `${overdueCount} actividad(es) atrasada(s)`
              : 'Sin actividades atrasadas'}
          </div>
        </div>
      </section>

      {subView === 'plan-anual-matriz' ? (
        <>
          {/* Strategic Objectives & Goals */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Objetivos y Metas del SG-SST · Vigencia {selectedYear}
                </h3>
                <p className="text-xs text-zinc-500">
                  Define los objetivos estratégicos e indicadores a los que se vinculan las actividades del plan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowObjForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5 text-orange-600" />
                <span>{showObjForm ? 'Cerrar Formulario' : 'Agregar Objetivo / Meta'}</span>
              </button>
            </div>

            {showObjForm && (
              <form
                onSubmit={handleAddObjSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 rounded-xl border border-orange-200 bg-orange-50/40 p-4"
              >
                <input
                  type="text"
                  value={objCode}
                  onChange={(e) => setObjCode(e.target.value)}
                  placeholder="Código OBJ"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs focus:border-orange-600 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={objTitle}
                  onChange={(e) => setObjTitle(e.target.value)}
                  placeholder="Objetivo SG-SST..."
                  className="lg:col-span-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={objGoal}
                  onChange={(e) => setObjGoal(e.target.value)}
                  placeholder="Meta cuantitativa..."
                  className="lg:col-span-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={objTargetPct}
                    onChange={(e) => setObjTargetPct(Number(e.target.value))}
                    aria-label="Meta %"
                    className="w-16 rounded-lg border border-zinc-300 bg-white px-2 py-2 font-mono text-xs focus:border-orange-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-white hover:bg-orange-700"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            )}

            {yearObjectives.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-xs text-zinc-500">
                No hay objetivos registrados aún para la vigencia {selectedYear}. Haz clic en &ldquo;Agregar Objetivo / Meta&rdquo; para iniciar.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {yearObjectives.map((obj) => {
                  const linkedActs = yearActivities.filter((a) => a.objectiveId === obj.id);
                  const objAvg =
                    linkedActs.length > 0
                      ? Math.round(
                          linkedActs.reduce((s, a) => s + a.progressPercent, 0) / linkedActs.length
                        )
                      : 0;
                  const isFiltered = objectiveFilter === obj.id;

                  return (
                    <div
                      key={obj.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        isFiltered
                          ? 'border-orange-500 bg-orange-50/50'
                          : 'border-zinc-200 bg-zinc-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono tabular-nums font-bold text-orange-700">
                              {obj.code}
                            </span>
                            <span className="text-zinc-400">·</span>
                            <span className="font-mono tabular-nums text-zinc-600">
                              Meta: {obj.targetPercent}%
                            </span>
                            <span className="text-zinc-400">·</span>
                            <span className="text-zinc-600">
                              {linkedActs.length} act. ({objAvg}%)
                            </span>
                          </div>
                          <h4 className="mt-1 text-xs sm:text-sm font-bold text-zinc-900">
                            {obj.objective}
                          </h4>
                          <p className="mt-1 text-xs text-zinc-600">{obj.goal}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setObjectiveFilter(isFiltered ? 'Todos' : obj.id)
                            }
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                              isFiltered
                                ? 'bg-orange-600 text-white'
                                : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
                            }`}
                          >
                            {isFiltered ? 'Todos' : 'Filtrar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteObjective(obj.id)}
                            aria-label={`Eliminar objetivo ${obj.code}`}
                            className="rounded-md p-1 text-zinc-400 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2.5 h-1.5 w-full rounded-sm bg-zinc-200 overflow-hidden">
                        <div className="h-full bg-orange-600" style={{ width: `${objAvg}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Activities Table & Filters */}
          <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
            <div className="p-4 border-b border-zinc-200 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar actividad, código, responsable o meta..."
                  className="w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                  {(['Todas', ...PHVA_PHASES] as const).map((ph) => (
                    <button
                      key={ph}
                      type="button"
                      onClick={() => setPhaseFilter(ph)}
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        phaseFilter === ph
                          ? 'bg-white text-orange-700 shadow-sm'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {ph}
                    </button>
                  ))}
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'Todos' | AnnualPlanActivityStatus)
                  }
                  aria-label="Filtrar por estado"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 focus:border-orange-600 focus:outline-none"
                >
                  <option value="Todos">Todos los estados</option>
                  <option value="Programada">Programada</option>
                  <option value="En Ejecución">En Ejecución</option>
                  <option value="Ejecutada">Ejecutada</option>
                  <option value="Atrasada">Atrasada</option>
                </select>
              </div>
            </div>

            {filteredActivities.length === 0 ? (
              <div className="p-10 text-center">
                <CalendarRange className="h-8 w-8 text-zinc-300 mx-auto" />
                <p className="mt-2 text-sm font-semibold text-zinc-800">
                  No hay actividades para la vigencia {selectedYear} con los filtros actuales
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setPhaseFilter('Todas');
                    setStatusFilter('Todos');
                    setObjectiveFilter('Todos');
                  }}
                  className="mt-4 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  Restablecer Filtros
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                      <th className="py-3 px-4">Código / PHVA</th>
                      <th className="py-3 px-4">Actividad, Meta y Recursos</th>
                      <th className="py-3 px-4">Responsable / Cronograma</th>
                      <th className="py-3 px-4 text-right">Presupuesto</th>
                      <th className="py-3 px-4">Avance y Estado</th>
                      <th className="py-3 px-4">Evidencias</th>
                      <th className="py-3 px-4 text-right">Seguimiento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-xs align-top">
                    {filteredActivities.map((act) => {
                      const linkedObj = objectives.find((o) => o.id === act.objectiveId);
                      return (
                        <tr key={act.id} className="hover:bg-zinc-50/80">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-mono tabular-nums font-bold text-orange-700">
                              {act.code}
                            </div>
                            <div className="mt-0.5 font-semibold text-zinc-700">
                              {act.phvaPhase}
                            </div>
                            {linkedObj && (
                              <div className="mt-0.5 font-mono text-[11px] text-zinc-500">
                                {linkedObj.code}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 max-w-md">
                            <div className="font-bold text-zinc-900">{act.activityName}</div>
                            <div className="mt-1 text-zinc-600">
                              <strong className="text-zinc-700">Meta:</strong> {act.goalTarget}
                            </div>
                            <div className="mt-1 text-[11px] text-zinc-500">
                              <strong>Recursos:</strong> {act.resources}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-semibold text-zinc-900">{act.responsible}</div>
                            <div className="mt-1 font-mono text-[11px] text-zinc-600">
                              Meses: {act.scheduledMonths.map((m) => MONTHS_SHORT[m - 1]).join(', ')}
                            </div>
                            <div className="mt-0.5 font-mono tabular-nums text-[11px] text-zinc-500">
                              Planeada: {act.plannedDate}
                              {act.executionDate ? ` · Real: ${act.executionDate}` : ''}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="font-mono tabular-nums font-bold text-zinc-900">
                              {formatCop(act.budgetAssigned)}
                            </div>
                            <div className="font-mono tabular-nums text-[11px] text-orange-700">
                              Ejec: {formatCop(act.budgetExecuted)}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap min-w-[140px]">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span
                                className={`inline-flex items-center gap-1 font-bold ${
                                  act.status === 'Ejecutada'
                                    ? 'text-emerald-700'
                                    : act.status === 'Atrasada'
                                      ? 'text-red-700'
                                      : act.status === 'En Ejecución'
                                        ? 'text-orange-700'
                                        : 'text-zinc-600'
                                }`}
                              >
                                {act.status === 'Ejecutada' ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                ) : act.status === 'Atrasada' ? (
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                ) : (
                                  <Clock className="h-3.5 w-3.5" />
                                )}
                                <span>{act.status}</span>
                              </span>
                              <span className="font-mono tabular-nums font-bold text-zinc-900">
                                {act.progressPercent}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-sm bg-zinc-200 overflow-hidden">
                              <div
                                className={`h-full ${
                                  act.status === 'Ejecutada'
                                    ? 'bg-emerald-600'
                                    : act.status === 'Atrasada'
                                      ? 'bg-red-700'
                                      : 'bg-orange-600'
                                }`}
                                style={{ width: `${act.progressPercent}%` }}
                              />
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openActivityModal(act)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:text-orange-800"
                            >
                              <Paperclip className="h-3.5 w-3.5" />
                              <span className="font-mono tabular-nums">
                                {act.evidences.length} soporte(s)
                              </span>
                            </button>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openActivityModal(act)}
                                className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                              >
                                <FileCheck2 className="h-3.5 w-3.5" />
                                <span>Control / Evidencias</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteActivity(act.id)}
                                aria-label={`Eliminar actividad ${act.code}`}
                                className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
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
          </section>
        </>
      ) : (
        /* SUB-VIEW 2: CRONOGRAMA GANTT Y REPOSITORIO DE EVIDENCIAS */
        <>
          <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
            <div className="p-5 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Cronograma Gantt Anual · Vigencia {selectedYear}
                </h3>
                <p className="text-xs text-zinc-500">
                  Haz clic en cualquier mes programado para marcar o desmarcar su ejecución y actualizar automáticamente el avance
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-sm bg-orange-100 border border-orange-400" />
                  <span>P: Programado</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-sm bg-orange-600" />
                  <span>E: Ejecutado</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-sm bg-red-100 border border-red-400" />
                  <span>!: Atrasado</span>
                </span>
              </div>
            </div>

            {yearActivities.length === 0 ? (
              <div className="p-10 text-center text-xs text-zinc-500">
                No hay actividades programadas para el año {selectedYear}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-700 font-semibold">
                      <th className="py-3 px-4 min-w-[260px]">Actividad / Responsable</th>
                      {MONTHS_SHORT.map((m) => (
                        <th key={m} className="py-3 px-1.5 text-center w-11">
                          {m}
                        </th>
                      ))}
                      <th className="py-3 px-3 text-right">Avance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {yearActivities.map((act) => (
                      <tr key={act.id} className="hover:bg-zinc-50/70">
                        <td className="py-3 px-4">
                          <div className="font-mono text-[11px] font-bold text-orange-700">
                            {act.code} · {act.phvaPhase}
                          </div>
                          <div className="font-semibold text-zinc-900 leading-snug">
                            {act.activityName}
                          </div>
                          <div className="text-[11px] text-zinc-500">{act.responsible}</div>
                        </td>
                        {MONTHS_SHORT.map((_, idx) => {
                          const monthNum = idx + 1;
                          const isScheduled = act.scheduledMonths.includes(monthNum);
                          const isExecuted = act.executedMonths.includes(monthNum);
                          const isOverdueCell =
                            isScheduled && !isExecuted && act.status === 'Atrasada';

                          return (
                            <td key={monthNum} className="py-2 px-1 text-center">
                              {isScheduled || isExecuted ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleMonthExecuted(act, monthNum)}
                                  title={`${MONTHS_SHORT[idx]} · Clic para alternar ejecución`}
                                  className={`h-7 w-8 rounded-md font-mono text-[11px] font-bold transition-colors ${
                                    isExecuted
                                      ? 'bg-orange-600 text-white hover:bg-orange-700'
                                      : isOverdueCell
                                        ? 'bg-red-100 border border-red-400 text-red-700 hover:bg-red-200'
                                        : 'bg-orange-100 border border-orange-300 text-orange-800 hover:bg-orange-200'
                                  }`}
                                >
                                  {isExecuted ? 'E' : isOverdueCell ? '!' : 'P'}
                                </button>
                              ) : (
                                <span className="text-zinc-300">·</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-zinc-900 whitespace-nowrap">
                          {act.progressPercent}%
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-zinc-50 font-semibold border-t-2 border-zinc-200">
                      <td className="py-2.5 px-4 text-xs text-zinc-700">
                        Total Ejecutadas / Programadas por Mes
                      </td>
                      {MONTHS_SHORT.map((_, idx) => {
                        const monthNum = idx + 1;
                        const pCount = yearActivities.filter((a) =>
                          a.scheduledMonths.includes(monthNum)
                        ).length;
                        const eCount = yearActivities.filter((a) =>
                          a.executedMonths.includes(monthNum)
                        ).length;
                        return (
                          <td
                            key={monthNum}
                            className="py-2.5 px-1 text-center font-mono tabular-nums text-[11px] text-zinc-700"
                          >
                            {pCount > 0 ? `${eCount}/${pCount}` : '-'}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-orange-700">
                        {avgProgress}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Consolidated Evidence Management Repository */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Gestión Consolidada de Evidencias · Vigencia {selectedYear}
                </h3>
                <p className="text-xs text-zinc-500">
                  Registra actas, facturas, certificados o registros fotográficos directamente sobre cualquier actividad del Plan Anual
                </p>
              </div>
              <span className="font-mono tabular-nums text-xs font-bold text-orange-700">
                {totalEvidences} evidencias registradas
              </span>
            </div>

            {yearActivities.length > 0 && (
              <form
                onSubmit={(e) => {
                  const target =
                    yearActivities.find((a) => a.id === repoTargetActId) ?? yearActivities[0];
                  if (target) handleAddEvidenceToActivity(target, e);
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
              >
                <select
                  value={repoTargetActId}
                  onChange={(e) => setRepoTargetActId(e.target.value)}
                  className="lg:col-span-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                >
                  {yearActivities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} · {a.activityName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Nombre del soporte o evidencia..."
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                />
                <select
                  value={evType}
                  onChange={(e) => setEvType(e.target.value as AnnualPlanEvidenceType)}
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                >
                  {EVIDENCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-600 cursor-pointer hover:bg-zinc-50 truncate">
                  <FolderOpen className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                  <span className="truncate">{evFileName || 'Adjuntar archivo...'}</span>
                  <input
                    type="file"
                    onChange={(e) => setEvFileName(e.target.files?.[0]?.name ?? '')}
                    className="sr-only"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-white hover:bg-orange-700"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>Cargar Evidencia</span>
                </button>
              </form>
            )}

            <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
              {yearActivities.flatMap((act) =>
                act.evidences.map((ev) => ({ act, ev }))
              ).length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  Aún no hay evidencias registradas en la vigencia {selectedYear}.
                </div>
              ) : (
                yearActivities.flatMap((act) =>
                  act.evidences.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-zinc-50/70 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-zinc-500">
                          <span className="font-mono font-bold text-orange-700">{act.code}</span>
                          <span>·</span>
                          <span className="font-semibold text-zinc-700">{ev.evidenceType}</span>
                          <span>·</span>
                          <span className="font-mono">{ev.referenceCode}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{ev.registeredDate}</span>
                        </div>
                        <div className="font-bold text-zinc-900">{ev.title}</div>
                        <div className="text-zinc-600">
                          {ev.notes}
                          {ev.fileName ? ` · Archivo: ${ev.fileName}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveEvidence(act, ev.id)}
                        aria-label={`Eliminar evidencia ${ev.title}`}
                        className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-700 shrink-0 self-start sm:self-center"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )
              )}
            </div>
          </section>
        </>
      )}

      {/* Modal: Registrar Nueva Actividad */}
      {showNewActModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-zinc-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-zinc-900">
                  Nueva Actividad · Plan Anual {selectedYear}
                </h3>
                <p className="text-xs text-zinc-500">
                  Define objetivo, meta, responsable, recursos, presupuesto y cronograma mensual
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewActModal(false)}
                aria-label="Cerrar modal"
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateActivitySubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Objetivo SG-SST Vinculado
                  </label>
                  <select
                    value={actObjId}
                    onChange={(e) => setActObjId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  >
                    {yearObjectives.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.code} · {o.objective}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Fase del Ciclo PHVA
                  </label>
                  <select
                    value={actPhase}
                    onChange={(e) =>
                      setActPhase(e.target.value as AnnualPlanActivity['phvaPhase'])
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  >
                    {PHVA_PHASES.map((ph) => (
                      <option key={ph} value={ph}>
                        {ph}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Descripción de la Actividad
                </label>
                <input
                  type="text"
                  required
                  value={actName}
                  onChange={(e) => setActName(e.target.value)}
                  placeholder="Ej. Capacitación en manejo seguro de gas GLP y extintores Tipo K"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Meta Esperada
                </label>
                <input
                  type="text"
                  value={actGoal}
                  onChange={(e) => setActGoal(e.target.value)}
                  placeholder="Ej. 100% del personal de cocina y parrilla certificado"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Responsable
                  </label>
                  <input
                    type="text"
                    value={actResp}
                    onChange={(e) => setActResp(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Presupuesto Asignado ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={actBudgetAssigned}
                    onChange={(e) => setActBudgetAssigned(Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Fecha Límite Planeada
                  </label>
                  <input
                    type="date"
                    value={actPlannedDate}
                    onChange={(e) => setActPlannedDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Recursos Requeridos (Humanos, Técnicos, Físicos, Financieros)
                </label>
                <input
                  type="text"
                  value={actResources}
                  onChange={(e) => setActResources(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Cronograma de Meses Programados
                </label>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {MONTHS_SHORT.map((m, idx) => {
                    const monthNum = idx + 1;
                    const active = actScheduledMonths.includes(monthNum);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          setActScheduledMonths((prev) =>
                            active
                              ? prev.filter((x) => x !== monthNum)
                              : [...prev, monthNum].sort((a, b) => a - b)
                          )
                        }
                        className={`rounded-md py-1.5 text-xs font-bold transition-colors ${
                          active
                            ? 'bg-orange-600 text-white'
                            : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Observaciones Iniciales
                </label>
                <textarea
                  rows={2}
                  value={actObs}
                  onChange={(e) => setActObs(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setShowNewActModal(false)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-700"
                >
                  Registrar Actividad
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Seguimiento de Avance, Presupuesto y Evidencias */}
      {activeActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-zinc-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
              <div>
                <div className="font-mono tabular-nums text-xs font-bold text-orange-700">
                  {activeActivity.code} · {activeActivity.phvaPhase} · Vigencia {activeActivity.year}
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-zinc-900">
                  {activeActivity.activityName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveActId(null)}
                aria-label="Cerrar seguimiento"
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Follow-up & Budget Form */}
              <form onSubmit={handleSaveFollowUp} className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="text-xs font-bold text-zinc-900">
                  Control de Avance y Ejecución Presupuestal
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Estado
                    </label>
                    <select
                      value={draftStatus}
                      onChange={(e) => {
                        const st = e.target.value as AnnualPlanActivityStatus;
                        setDraftStatus(st);
                        if (st === 'Ejecutada') setDraftProgress(100);
                      }}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    >
                      <option value="Programada">Programada</option>
                      <option value="En Ejecución">En Ejecución</option>
                      <option value="Ejecutada">Ejecutada</option>
                      <option value="Atrasada">Atrasada</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Presupuesto Ejecutado ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draftBudgetExec}
                      onChange={(e) => setDraftBudgetExec(Number(e.target.value))}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Fecha Real de Ejecución
                    </label>
                    <input
                      type="date"
                      value={draftExecDate}
                      onChange={(e) => setDraftExecDate(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-zinc-700">Avance de la Actividad</span>
                    <span className="font-mono tabular-nums font-bold text-orange-700">
                      {draftProgress}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={draftProgress}
                    onChange={(e) => setDraftProgress(Number(e.target.value))}
                    className="w-full accent-orange-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Observaciones de Seguimiento
                  </label>
                  <textarea
                    rows={2}
                    value={draftObs}
                    onChange={(e) => setDraftObs(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700"
                  >
                    Guardar Avance y Presupuesto
                  </button>
                </div>
              </form>

              {/* Activity Evidences Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-zinc-900">
                    Evidencias Documentales ({activeActivity.evidences.length})
                  </h4>
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                    <Calendar className="h-3.5 w-3.5 text-orange-600" />
                    <span>Planeada: {activeActivity.plannedDate}</span>
                  </span>
                </div>

                <form
                  onSubmit={(e) => handleAddEvidenceToActivity(activeActivity, e)}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-orange-200 bg-orange-50/40 p-3.5"
                >
                  <input
                    type="text"
                    required
                    value={evTitle}
                    onChange={(e) => setEvTitle(e.target.value)}
                    placeholder="Título de la evidencia (ej. Acta de asistencia)..."
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                  />
                  <select
                    value={evType}
                    onChange={(e) => setEvType(e.target.value as AnnualPlanEvidenceType)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                  >
                    {EVIDENCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={evRef}
                    onChange={(e) => setEvRef(e.target.value)}
                    placeholder="Código / Radicado (ej. ACT-04)"
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs focus:border-orange-600 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={evDate}
                      onChange={(e) => setEvDate(e.target.value)}
                      className="flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-xs focus:border-orange-600 focus:outline-none"
                    />
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-700 cursor-pointer hover:bg-zinc-50">
                      <FolderOpen className="h-3.5 w-3.5 text-orange-600" />
                      <span className="max-w-[90px] truncate">
                        {evFileName || 'Archivo'}
                      </span>
                      <input
                        type="file"
                        onChange={(e) => setEvFileName(e.target.files?.[0]?.name ?? '')}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={evNotes}
                    onChange={(e) => setEvNotes(e.target.value)}
                    placeholder="Notas o resumen del soporte..."
                    className="sm:col-span-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      <span>Agregar Evidencia</span>
                    </button>
                  </div>
                </form>

                {activeActivity.evidences.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-2">
                    No hay soportes cargados para esta actividad todavía.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200">
                    {activeActivity.evidences.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3 flex items-start justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-zinc-900">{ev.title}</div>
                          <div className="text-zinc-500 mt-0.5">
                            {ev.evidenceType} · <span className="font-mono">{ev.referenceCode}</span> ·{' '}
                            <span className="font-mono tabular-nums">{ev.registeredDate}</span>
                            {ev.fileName ? ` · Archivo: ${ev.fileName}` : ''}
                          </div>
                          <div className="text-zinc-600 mt-0.5">{ev.notes}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveEvidence(activeActivity, ev.id)}
                          aria-label={`Quitar evidencia ${ev.title}`}
                          className="text-zinc-400 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

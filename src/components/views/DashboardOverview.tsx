import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  CalendarCheck,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Download,
  FileSignature,
  FileSpreadsheet,
  Flame,
  MailOpen,
  Package,
  Plus,
  Scale,
  ShieldAlert,
  Store,
} from 'lucide-react';
import {
  AnnualPlanActivity,
  CashMovement,
  CompanyNormProfile,
  DiningTable,
  DivulgationRecord,
  DocumentVerificationItem,
  Gtc45RiskEntry,
  InventoryItem,
  KitchenOrder,
  NavSectionId,
  NormogramaEntry,
  ObservationalCriterion,
  ObservationalMetadata,
  OrderStatus,
  PsychosocialEvaluation,
  PsychosocialInterventionAction,
  Reservation,
  ReservationStatus,
  SstPolicyConfig,
  TableStatus,
} from '../../types/gastrobar';
import {
  OBSERVATIONAL_BLOCKS,
  OBSERVATIONAL_CHAPTERS,
} from '../../data/observationalDiagnosisData';
import { evaluateGtc45Risk } from '../../utils/gtc45Math';
import { downloadObservationalDiagnosisExcel } from '../../utils/observationalExcel';
import { evaluateGlobalDiagnosis } from '../../utils/observationalMath';

interface DashboardOverviewProps {
  gtc45Risks: Gtc45RiskEntry[];
  sstPolicy: SstPolicyConfig;
  verifications: DocumentVerificationItem[];
  divulgations: DivulgationRecord[];
  normProfile: CompanyNormProfile;
  norms: NormogramaEntry[];
  psychosocialEvaluations: PsychosocialEvaluation[];
  psychosocialActions: PsychosocialInterventionAction[];
  annualPlanActivities: AnnualPlanActivity[];
  observationalMetadata: ObservationalMetadata;
  observationalCriteria: ObservationalCriterion[];
  tables: DiningTable[];
  orders: KitchenOrder[];
  reservations: Reservation[];
  inventory: InventoryItem[];
  cashMovements: CashMovement[];
  currency: string;
  onNavigate: (section: NavSectionId) => void;
  onAdvanceOrder: (orderId: string) => void;
  onOpenNewOrder: () => void;
  onOpenNewReservation: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  gtc45Risks,
  sstPolicy,
  verifications,
  divulgations,
  normProfile,
  norms,
  psychosocialEvaluations,
  psychosocialActions,
  annualPlanActivities,
  observationalMetadata,
  observationalCriteria,
  tables,
  orders,
  reservations,
  inventory,
  cashMovements,
  currency,
  onNavigate,
  onAdvanceOrder,
  onOpenNewOrder,
  onOpenNewReservation,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'Todas' | 'Salón Principal' | 'Terraza' | 'Barra'>(
    'Todas'
  );

  // GTC 45 Calculations
  const riskLevelsCount = gtc45Risks.reduce(
    (acc, r) => {
      const lv = evaluateGtc45Risk(r.nd, r.ne, r.nc).level;
      acc[lv] += 1;
      return acc;
    },
    { I: 0, II: 0, III: 0, IV: 0 }
  );
  const priorityRisksCount = riskLevelsCount.I + riskLevelsCount.II;

  // Module 2: Policy, Signed Docs & Email Traceability
  const signedDocsCount = verifications.filter((v) => v.signedByGerente).length;
  const emailsOpenedCount = divulgations.filter((d) => d.emailOpened).length;
  const policiesOpenedCount = divulgations.filter((d) => d.policyOpened).length;
  const responsibilitiesOpenedCount = divulgations.filter((d) => d.responsibilitiesOpened).length;
  const confirmedReadsCount = divulgations.filter((d) => d.acknowledged).length;
  const traceabilityPct =
    divulgations.length > 0 ? Math.round((confirmedReadsCount / divulgations.length) * 100) : 0;

  // Module 3: Normograma
  const cumpleNorms = norms.filter((n) => n.complianceStatus === 'Cumple').length;
  const processNorms = norms.filter((n) => n.complianceStatus === 'En Proceso').length;
  const noCumpleNorms = norms.filter((n) => n.complianceStatus === 'No Cumple').length;
  const normCompliancePct = norms.length > 0 ? Math.round((cumpleNorms / norms.length) * 100) : 0;

  // Module 4: Batería de Riesgos Psicosociales
  const psicoVeryHighCount = psychosocialEvaluations.filter(
    (e) => e.generalLevel === 'Riesgo muy alto'
  ).length;
  const psicoHighCount = psychosocialEvaluations.filter(
    (e) => e.generalLevel === 'Riesgo alto'
  ).length;
  const psicoSveCount = psychosocialEvaluations.filter((e) => e.requiresSve).length;
  const psicoClosedActions = psychosocialActions.filter(
    (a) => a.status === 'Cerrada / Eficaz'
  ).length;
  const psicoAvgProgress =
    psychosocialActions.length > 0
      ? Math.round(
          psychosocialActions.reduce((s, a) => s + a.progressPercent, 0) /
            psychosocialActions.length
        )
      : 0;

  // Module 5: Plan Anual de Trabajo (Vigencia 2026)
  const currentYearActivities = annualPlanActivities.filter((a) => a.year === 2026);
  const annualPlanScope =
    currentYearActivities.length > 0 ? currentYearActivities : annualPlanActivities;
  const annualPlanExecutedCount = annualPlanScope.filter(
    (a) => a.status === 'Ejecutada'
  ).length;
  const annualPlanOverdue = annualPlanScope.filter((a) => a.status === 'Atrasada');
  const annualPlanAvgProgress =
    annualPlanScope.length > 0
      ? Math.round(
          annualPlanScope.reduce((s, a) => s + a.progressPercent, 0) /
            annualPlanScope.length
        )
      : 0;
  const annualPlanBudgetAssigned = annualPlanScope.reduce(
    (s, a) => s + a.budgetAssigned,
    0
  );
  const annualPlanBudgetExecuted = annualPlanScope.reduce(
    (s, a) => s + a.budgetExecuted,
    0
  );
  const annualPlanEvidencesCount = annualPlanScope.reduce(
    (s, a) => s + a.evidences.length,
    0
  );

  // Module 6: Diagnóstico Observacional SENA
  const obsSummary = evaluateGlobalDiagnosis(
    OBSERVATIONAL_CHAPTERS,
    observationalCriteria
  );

  // Live Gastrobar Operation
  const totalIncome = cashMovements
    .filter((m) => m.type === 'Ingreso')
    .reduce((acc, m) => acc + m.amount, 0);
  const occupiedCount = tables.filter(
    (t) => t.status === TableStatus.OCUPADA || t.status === TableStatus.CUENTA
  ).length;
  const activeOrders = orders.filter((o) => o.status !== OrderStatus.ENTREGADO);
  const lowStockCount = inventory.filter((i) => i.stock <= i.minStock).length;
  const activeReservations = reservations.filter(
    (r) => r.status === ReservationStatus.CONFIRMADA || r.status === ReservationStatus.PENDIENTE
  ).length;
  const filteredTables =
    zoneFilter === 'Todas' ? tables : tables.filter((t) => t.zone === zoneFilter);

  // Unified Actionable Alerts (real data from modules)
  const priorityAlerts: {
    id: string;
    module: string;
    title: string;
    detail: string;
    severity: 'critical' | 'warning';
    target: NavSectionId;
  }[] = [];

  gtc45Risks
    .filter((r) => evaluateGtc45Risk(r.nd, r.ne, r.nc).level === 'I')
    .slice(0, 2)
    .forEach((r) => {
      priorityAlerts.push({
        id: `alert-gtc-${r.id}`,
        module: 'Matriz GTC 45',
        title: `Riesgo Nivel I · ${r.zone} (${r.activity})`,
        detail: r.hazardDescription,
        severity: 'critical',
        target: 'gtc45-matriz',
      });
    });

  psychosocialEvaluations
    .filter((e) => e.generalLevel === 'Riesgo muy alto' || e.generalLevel === 'Riesgo alto')
    .slice(0, 2)
    .forEach((e) => {
      priorityAlerts.push({
        id: `alert-psi-${e.id}`,
        module: 'Batería Psicosocial',
        title: `${e.generalLevel} · ${e.workerName} (${e.roleTitle})`,
        detail: `Intralaboral ${e.intralaboralScore.toFixed(1)} · Estrés ${e.stressScore.toFixed(1)} · SVE activo`,
        severity: e.generalLevel === 'Riesgo muy alto' ? 'critical' : 'warning',
        target: 'psico-evaluaciones',
      });
    });

  if (divulgations.length - confirmedReadsCount > 0) {
    priorityAlerts.push({
      id: 'alert-sst-trace',
      module: 'Trazabilidad SST',
      title: `${divulgations.length - confirmedReadsCount} trabajadores sin confirmación de lectura`,
      detail: `${emailsOpenedCount} correos abiertos · ${policiesOpenedCount} políticas y ${responsibilitiesOpenedCount} cartas de cargo abiertas`,
      severity: 'warning',
      target: 'sst-actuar',
    });
  }

  if (noCumpleNorms > 0 || !sstPolicy.signedByGerente) {
    priorityAlerts.push({
      id: 'alert-norm-pending',
      module: !sstPolicy.signedByGerente ? 'Política SST' : 'Normograma Legal',
      title: !sstPolicy.signedByGerente
        ? 'Política de SST pendiente de firma gerencial'
        : `${noCumpleNorms} normas legales en estado "No Cumple"`,
      detail: !sstPolicy.signedByGerente
        ? 'Firma la política para habilitar el envío automático por correo a los 15 cargos.'
        : 'Requiere plan de cierre documental en el normograma adaptable.',
      severity: 'critical',
      target: !sstPolicy.signedByGerente ? 'sst-politica' : 'normograma-matriz',
    });
  }

  annualPlanOverdue.slice(0, 2).forEach((act) => {
    priorityAlerts.push({
      id: `alert-pat-${act.id}`,
      module: 'Plan Anual de Trabajo',
      title: `Actividad atrasada · ${act.activityName}`,
      detail: `Responsable: ${act.responsible} · Fecha planeada: ${act.plannedDate} · Avance: ${act.progressPercent}%`,
      severity: 'warning',
      target: 'plan-anual-cronograma',
    });
  });

  obsSummary.chapterSummaries
    .filter((c) => c.summary.category === 'CRÍTICO')
    .slice(0, 2)
    .forEach(({ chapter, summary }) => {
      priorityAlerts.push({
        id: `alert-obs-${chapter.id}`,
        module: 'Diagnóstico SENA',
        title: `${chapter.title} en estado CRÍTICO (${summary.percentage ?? 0}%)`,
        detail: summary.hasCriticalBreach
          ? 'Activada regla de criticidad por criterio clave calificado en 1 o 2.'
          : 'Índice inferior al 50%: requiere acción inmediata.',
        severity: 'critical',
        target: 'diagnostico-instrumento',
      });
    });

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-orange-100">
              Dashboard Principal · {normProfile.razonSocial}
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white text-balance">
              Tablero Integral SG-SST, Riesgo Psicosocial y Operación
            </h2>
            <p className="mt-2 text-sm text-orange-50/95">
              Supervisa en un solo lugar la Matriz GTC 45, Política SST y trazabilidad por correo, Normograma legal, Batería Psicosocial y el servicio diario del gastrobar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('gtc45-matriz')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-orange-700 shadow-sm transition-colors hover:bg-orange-50 whitespace-nowrap shrink-0"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Matriz GTC 45</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('psico-evaluaciones')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-800 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-900 whitespace-nowrap shrink-0"
            >
              <Brain className="h-4 w-4 shrink-0" />
              <span>Batería Psicosocial</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('plan-anual-matriz')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700 whitespace-nowrap shrink-0"
            >
              <CalendarRange className="h-4 w-4 shrink-0" />
              <span>Plan Anual</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sst-actuar')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700 whitespace-nowrap shrink-0"
            >
              <MailOpen className="h-4 w-4 shrink-0" />
              <span>Trazabilidad SST</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('diagnostico-resumen')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700 whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="h-4 w-4 shrink-0" />
              <span>Diagnóstico SENA</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sheets-sync')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span>Google Sheets</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewOrder}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Nueva Comanda</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column SG-SST Primary KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Matriz GTC 45 · Prioritarios</span>
            <ShieldAlert className="h-4 w-4 text-red-700" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {priorityRisksCount} / {gtc45Risks.length}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
            <span className="text-zinc-500 font-mono tabular-nums">
              N.I: {riskLevelsCount.I} · N.II: {riskLevelsCount.II}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('gtc45-matriz')}
              className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:text-orange-700 whitespace-nowrap"
            >
              <span>Ver Matriz</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Política SST y Trazabilidad</span>
            <FileSignature className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {traceabilityPct}% leído
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
            <span className="text-zinc-500 font-mono tabular-nums">
              {emailsOpenedCount}/{divulgations.length} correos abiertos
            </span>
            <button
              type="button"
              onClick={() => onNavigate('sst-actuar')}
              className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:text-orange-700 whitespace-nowrap"
            >
              <span>Auditar</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Cumplimiento Normograma</span>
            <Scale className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {normCompliancePct}%
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
            <span className="text-zinc-500 font-mono tabular-nums">
              {cumpleNorms}/{norms.length} normas al día
            </span>
            <button
              type="button"
              onClick={() => onNavigate('normograma-matriz')}
              className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:text-orange-700 whitespace-nowrap"
            >
              <span>Normograma</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Riesgo Psicosocial (SVE)</span>
            <Brain className="h-4 w-4 text-red-700" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {psicoSveCount} casos SVE
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
            <span className="text-zinc-500 font-mono tabular-nums">
              Plan intervención: {psicoAvgProgress}%
            </span>
            <button
              type="button"
              onClick={() => onNavigate('psico-intervencion')}
              className="inline-flex items-center gap-1 font-semibold text-red-700 hover:text-red-800 whitespace-nowrap"
            >
              <span>Seguimiento</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* SG-SST Module Breakdown + Priority Action Feed */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Consolidated SG-SST Module Status */}
        <div className="xl:col-span-6 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-5 py-4">
            <div>
              <h3 className="font-display text-base font-bold text-zinc-900">
                Estado Consolidado del SG-SST
              </h3>
              <p className="text-xs text-zinc-500">
                Resumen de los cinco módulos normativos y acceso directo
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sst-verificar')}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap shrink-0"
            >
              Lista de Chequeo
            </button>
          </div>

          <div className="divide-y divide-zinc-100">
            {/* Module 1 */}
            <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-zinc-50/70">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="text-xs font-bold text-zinc-900">
                  1. Matriz de Riesgos GTC 45 en Gastrobar
                </div>
                <div className="text-xs text-zinc-500 font-mono tabular-nums">
                  Crítico (I): {riskLevelsCount.I} · Corregir (II): {riskLevelsCount.II} · Mejorar (III): {riskLevelsCount.III} · Mantener (IV): {riskLevelsCount.IV}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('gtc45-matriz')}
                className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap shrink-0"
              >
                Abrir Matriz
              </button>
            </div>

            {/* Module 2 */}
            <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-zinc-50/70">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-zinc-900">
                    2. Política SST, Organigrama y Trazabilidad Documental
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-orange-700">
                    {signedDocsCount}/{verifications.length} firmados
                  </span>
                </div>
                <div className="text-xs text-zinc-500 font-mono tabular-nums">
                  Políticas abiertas: {policiesOpenedCount} · Responsabilidades abiertas: {responsibilitiesOpenedCount} · Confirmadas: {confirmedReadsCount}
                </div>
                <div className="h-1.5 w-full rounded-sm bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full bg-orange-600"
                    style={{ width: `${traceabilityPct}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('sst-organigrama')}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap shrink-0"
              >
                Ver Cargos
              </button>
            </div>

            {/* Module 3 */}
            <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-zinc-50/70">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-zinc-900">
                    3. Normograma Legal ({normProfile.sector})
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-zinc-800">
                    {normCompliancePct}% cumple
                  </span>
                </div>
                <div className="text-xs text-zinc-500 font-mono tabular-nums">
                  Cumple: {cumpleNorms} · En Proceso: {processNorms} · No Cumple: {noCumpleNorms}
                </div>
                <div className="h-1.5 w-full rounded-sm bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600"
                    style={{ width: `${normCompliancePct}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('normograma-matriz')}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap shrink-0"
              >
                Consultar
              </button>
            </div>

            {/* Module 4 */}
            <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-zinc-50/70">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-zinc-900">
                    4. Batería de Riesgos Psicosociales (Res. 2764/2022)
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-red-700">
                    {psicoVeryHighCount + psicoHighCount} altos/muy altos
                  </span>
                </div>
                <div className="text-xs text-zinc-500 font-mono tabular-nums">
                  Evaluaciones: {psychosocialEvaluations.length} · Acciones cerradas: {psicoClosedActions}/{psychosocialActions.length} · Avance: {psicoAvgProgress}%
                </div>
                <div className="h-1.5 w-full rounded-sm bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full bg-red-700"
                    style={{ width: `${psicoAvgProgress}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('psico-evaluaciones')}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap shrink-0"
              >
                Evaluaciones
              </button>
            </div>

            {/* Module 5: Plan Anual de Trabajo */}
            <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-zinc-50/70">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-zinc-900">
                    5. Plan Anual de Trabajo SG-SST (Vigencia 2026)
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-orange-700">
                    {annualPlanAvgProgress}% avance
                  </span>
                </div>
                <div className="text-xs text-zinc-500 font-mono tabular-nums">
                  Ejecutadas: {annualPlanExecutedCount}/{annualPlanScope.length} · Evidencias: {annualPlanEvidencesCount} · Presupuesto: ${Math.round(annualPlanBudgetExecuted).toLocaleString('es-CO')} / ${Math.round(annualPlanBudgetAssigned).toLocaleString('es-CO')}
                </div>
                <div className="h-1.5 w-full rounded-sm bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full bg-orange-600"
                    style={{ width: `${annualPlanAvgProgress}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('plan-anual-matriz')}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap shrink-0"
              >
                Ver Plan
              </button>
            </div>

            {/* Module 6: Diagnóstico Observacional SST (SENA) */}
            <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-zinc-50/70">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-zinc-900">
                    6. Diagnóstico Observacional SST (SENA · 11 Capítulos)
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-red-700">
                    {obsSummary.global.percentage ?? 0}% · {obsSummary.global.category}
                  </span>
                </div>
                <div className="text-xs text-zinc-500 font-mono tabular-nums">
                  Cap. Críticos: {obsSummary.criticalChaptersCount} · Cap. Deficientes: {obsSummary.deficientChaptersCount} · Hallazgos (1-2): {obsSummary.lowScoreItems.length}
                </div>
                <div className="h-1.5 w-full rounded-sm bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full bg-orange-600"
                    style={{ width: `${obsSummary.global.percentage ?? 0}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadObservationalDiagnosisExcel({
                      metadata: observationalMetadata,
                      chapters: OBSERVATIONAL_CHAPTERS,
                      blocks: OBSERVATIONAL_BLOCKS,
                      criteria: observationalCriteria,
                    })
                  }
                  title="Descargar Diagnóstico Observacional en Excel"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('diagnostico-resumen')}
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
                >
                  Ver
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Priority SST & Psychosocial Alerts */}
        <div className="xl:col-span-6 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-5 py-4">
            <div>
              <h3 className="font-display text-base font-bold text-zinc-900">
                Alertas Prioritarias y Pendientes SST
              </h3>
              <p className="text-xs text-zinc-500">
                Hallazgos críticos detectados en matrices, correos y evaluaciones psicosociales
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs font-bold text-red-700 shrink-0">
              {priorityAlerts.length} alertas
            </span>
          </div>

          <div className="divide-y divide-zinc-100">
            {priorityAlerts.length === 0 ? (
              <div className="p-8 text-center">
                <ClipboardCheck className="mx-auto h-8 w-8 text-emerald-600" />
                <p className="mt-2 text-sm font-semibold text-zinc-800">
                  Sin hallazgos críticos pendientes
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Todos los módulos del SG-SST están al día.
                </p>
              </div>
            ) : (
              priorityAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-zinc-50/70"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <AlertTriangle
                        className={`h-3.5 w-3.5 shrink-0 ${
                          alert.severity === 'critical' ? 'text-red-700' : 'text-orange-600'
                        }`}
                      />
                      <span
                        className={`font-semibold ${
                          alert.severity === 'critical' ? 'text-red-700' : 'text-orange-700'
                        }`}
                      >
                        {alert.module}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-zinc-900">{alert.title}</div>
                    <div className="text-xs text-zinc-500 truncate">{alert.detail}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(alert.target)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap shrink-0"
                  >
                    <span>Gestionar</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Gastrobar Live Operational Section */}
      <section className="space-y-4 pt-2 border-t border-zinc-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900">
              Operación del Gastrobar en Tiempo Real
            </h3>
            <p className="text-xs text-zinc-500">
              Control rápido de ventas del turno, comandas en parrilla, mesas y reservas
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenNewReservation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
            >
              <CalendarCheck className="h-3.5 w-3.5 text-red-700" />
              <span>Registrar Reserva</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('salon-mesas')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
            >
              <Store className="h-3.5 w-3.5 text-orange-600" />
              <span>Ir a Salón</span>
            </button>
          </div>
        </div>

        {/* 4 Operational KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Ingresos de Hoy</span>
              <CreditCard className="h-4 w-4 text-orange-600" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-zinc-900">
              {currency}{totalIncome.toFixed(2)}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
              <span>{cashMovements.length} movimientos</span>
              <button
                type="button"
                onClick={() => onNavigate('caja-movimientos')}
                className="font-semibold text-orange-600 hover:text-orange-700"
              >
                Caja
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Mesas Ocupadas</span>
              <Store className="h-4 w-4 text-orange-600" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-zinc-900">
              {occupiedCount} / {tables.length}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
              <span>{activeReservations} reservas activas</span>
              <button
                type="button"
                onClick={() => onNavigate('salon-mesas')}
                className="font-semibold text-orange-600 hover:text-orange-700"
              >
                Mesas
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Comandas Activas</span>
              <Flame className="h-4 w-4 text-red-700" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-zinc-900">
              {activeOrders.length}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
              <span>En parrilla y pase</span>
              <button
                type="button"
                onClick={() => onNavigate('salon-comandas')}
                className="font-semibold text-red-700 hover:text-red-800"
              >
                Cocina
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Alertas de Stock</span>
              <Package className="h-4 w-4 text-red-700" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-zinc-900">
              {lowStockCount} insumos
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className={lowStockCount > 0 ? 'font-medium text-red-700' : 'text-zinc-500'}>
                {lowStockCount > 0 ? 'Requiere reposición' : 'Niveles óptimos'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('inventario-stock')}
                className="font-semibold text-orange-600 hover:text-orange-700"
              >
                Stock
              </button>
            </div>
          </div>
        </div>

        {/* Active Kitchen Orders & Quick Table Grid */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Active Kitchen Orders */}
          <div className="xl:col-span-6 rounded-xl border border-zinc-200 bg-white">
            <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-5 py-4">
              <div>
                <h4 className="font-display text-sm font-bold text-zinc-900">
                  Comandas en Servicio
                </h4>
                <p className="text-xs text-zinc-500">
                  Despacha pedidos listos directamente desde el tablero
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('salon-comandas')}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap shrink-0"
              >
                Ver todas
              </button>
            </div>

            <div className="divide-y divide-zinc-100">
              {activeOrders.length === 0 ? (
                <div className="p-8 text-center">
                  <ClipboardList className="mx-auto h-8 w-8 text-zinc-400" />
                  <p className="mt-2 text-sm font-medium text-zinc-700">
                    No hay comandas pendientes en cocina
                  </p>
                  <button
                    type="button"
                    onClick={onOpenNewOrder}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Crear Comanda</span>
                  </button>
                </div>
              ) : (
                activeOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-zinc-50/70"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span className="font-mono font-bold text-zinc-900">{order.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-orange-700">
                          Mesa {order.tableNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{order.waiter}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{order.createdAt}</span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-zinc-800 truncate">
                        {order.items.map((it) => `${it.quantity}x ${it.name}`).join(', ')}
                      </p>
                      <div className="mt-1 text-xs font-medium text-zinc-600">
                        Estado:{' '}
                        <span
                          className={
                            order.status === OrderStatus.LISTO
                              ? 'font-semibold text-orange-700'
                              : 'font-semibold text-red-700'
                          }
                        >
                          {order.status}
                        </span>
                        <span className="mx-1.5 text-zinc-300">·</span>
                        <span className="font-mono tabular-nums font-semibold text-zinc-900">
                          {currency}{order.total.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAdvanceOrder(order.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
                          order.status === OrderStatus.PREPARACION
                            ? 'bg-orange-600 hover:bg-orange-700'
                            : 'bg-red-700 hover:bg-red-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {order.status === OrderStatus.PREPARACION
                            ? 'Marcar Listo'
                            : 'Confirmar Entrega'}
                        </span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right: Quick Table Status */}
          <div className="xl:col-span-6 rounded-xl border border-zinc-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4">
              <div>
                <h4 className="font-display text-sm font-bold text-zinc-900">
                  Estado del Salón
                </h4>
                <p className="text-xs text-zinc-500">Vista rápida por zona de atención</p>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1">
                {(['Todas', 'Salón Principal', 'Terraza', 'Barra'] as const).map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setZoneFilter(zone)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      zoneFilter === zone
                        ? 'bg-white text-orange-700 font-semibold shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {zone === 'Salón Principal' ? 'Salón' : zone}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
              {filteredTables.map((table) => {
                const isOccupied = table.status === TableStatus.OCUPADA;
                const isCuenta = table.status === TableStatus.CUENTA;
                const isReserved = table.status === TableStatus.RESERVADA;

                return (
                  <button
                    key={table.id}
                    type="button"
                    onClick={() => onNavigate('salon-mesas')}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors hover:border-orange-500 ${
                      isOccupied
                        ? 'border-orange-300 bg-orange-50/70'
                        : isCuenta
                          ? 'border-red-300 bg-red-50/70'
                          : isReserved
                            ? 'border-zinc-300 bg-zinc-100'
                            : 'border-zinc-200 bg-white hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-zinc-900">
                        Mesa {table.number}
                      </span>
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        {table.capacity}p
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-zinc-500 truncate">{table.zone}</div>
                    <div className="mt-3 flex items-center justify-between gap-1 border-t border-zinc-200/70 pt-2 text-xs">
                      <span
                        className={`font-semibold ${
                          isOccupied
                            ? 'text-orange-700'
                            : isCuenta
                              ? 'text-red-700'
                              : isReserved
                                ? 'text-zinc-700'
                                : 'text-zinc-600'
                        }`}
                      >
                        {table.status}
                      </span>
                      {table.currentTotal > 0 && (
                        <span className="font-mono font-bold tabular-nums text-zinc-900">
                          {currency}{table.currentTotal.toFixed(0)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

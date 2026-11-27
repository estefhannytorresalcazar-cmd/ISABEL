import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileText,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { OFFICIAL_MINTRABAJO_PROTOCOLS } from '../../data/psychosocialData';
import {
  NavSectionId,
  OrgChartRole,
  PsychosocialEvaluation,
  PsychosocialFormType,
  PsychosocialInterventionAction,
  PsychosocialInterventionDomain,
  PsychosocialInterventionStatus,
  PsychosocialInterventionType,
  PsychosocialRiskLevel,
} from '../../types/gastrobar';
import {
  computePsychosocialEvaluation,
  getRiskLevelColorMeta,
} from '../../utils/psychosocialMath';

interface PsychosocialViewProps {
  subView: 'psico-evaluaciones' | 'psico-intervencion';
  evaluations: PsychosocialEvaluation[];
  actions: PsychosocialInterventionAction[];
  orgRoles: OrgChartRole[];
  companyName: string;
  onNavigate: (section: NavSectionId) => void;
  onAddEvaluation: (evaluation: Omit<PsychosocialEvaluation, 'id'>) => void;
  onDeleteEvaluation: (id: string) => void;
  onAddAction: (action: Omit<PsychosocialInterventionAction, 'id'>) => void;
  onUpdateAction: (action: PsychosocialInterventionAction) => void;
  onDeleteAction: (id: string) => void;
}

const ALL_RISK_LEVELS: PsychosocialRiskLevel[] = [
  'Riesgo muy alto',
  'Riesgo alto',
  'Riesgo medio',
  'Riesgo bajo',
  'Sin riesgo',
];

const ALL_DOMAINS: PsychosocialInterventionDomain[] = [
  'Liderazgo y Relaciones Sociales',
  'Control sobre el Trabajo',
  'Demandas del Trabajo',
  'Recompensas',
  'Factores Extralaborales',
  'Manejo del Estrés',
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadEvaluationSheetHtml(ev: PsychosocialEvaluation, companyName: string): void {
  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Ficha Psicosocial ${escapeHtml(ev.recordCode)} - ${escapeHtml(ev.workerName)}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #18181b; margin: 36px; line-height: 1.5; }
    .header { border-bottom: 3px solid #ea580c; padding-bottom: 14px; margin-bottom: 20px; display: flex; justify-content: space-between; }
    .brand { font-size: 18px; font-weight: 700; color: #b91c1c; }
    .sub { font-size: 12px; color: #52525b; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
    th, td { border: 1px solid #d4d4d8; padding: 8px 10px; text-align: left; }
    th { background: #fff7ed; color: #9a3412; font-weight: 700; }
    .box { border: 1px solid #e4e4e7; background: #fafafa; padding: 14px; margin-top: 14px; border-radius: 6px; }
    h2 { font-size: 15px; color: #9a3412; margin-top: 20px; margin-bottom: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(companyName)}</div>
      <div class="sub">Informe Individual · Batería de Riesgos Psicosociales (Resolución 2764 de 2022)</div>
    </div>
    <div style="text-align:right; font-size:12px;">
      <strong>Código:</strong> ${escapeHtml(ev.recordCode)}<br/>
      <strong>Fecha Evaluación:</strong> ${escapeHtml(ev.evaluationDate)}<br/>
      <strong>Próxima Medición:</strong> ${escapeHtml(ev.nextEvaluationDate)}
    </div>
  </div>
  <table>
    <tr><th>Trabajador</th><td>${escapeHtml(ev.workerName)}</td><th>Documento</th><td>${escapeHtml(ev.documentId)}</td></tr>
    <tr><th>Cargo / Área</th><td>${escapeHtml(ev.roleTitle)} · ${escapeHtml(ev.area)}</td><th>Instrumento</th><td>${escapeHtml(ev.formType)}</td></tr>
    <tr><th>Psicólogo Evaluador</th><td>${escapeHtml(ev.psychologistName)}</td><th>Licencia SST</th><td>${escapeHtml(ev.psychologistLicense)}</td></tr>
  </table>
  <h2>Resultados Globales de Riesgo Psicosocial</h2>
  <table>
    <thead>
      <tr><th>Componente</th><th>Puntaje Transformado (0-100)</th><th>Nivel de Riesgo Oficial</th></tr>
    </thead>
    <tbody>
      <tr><td>Total Factores Intralaborales</td><td>${ev.intralaboralScore.toFixed(1)}</td><td><strong>${escapeHtml(ev.intralaboralLevel)}</strong></td></tr>
      <tr><td>Total Factores Extralaborales</td><td>${ev.extralaboralScore.toFixed(1)}</td><td><strong>${escapeHtml(ev.extralaboralLevel)}</strong></td></tr>
      <tr><td>Puntaje Total General Psicosocial</td><td>${ev.generalScore.toFixed(1)}</td><td><strong>${escapeHtml(ev.generalLevel)}</strong></td></tr>
      <tr><td>Cuestionario de Síntomas de Estrés</td><td>${ev.stressScore.toFixed(1)}</td><td><strong>${escapeHtml(ev.stressLevel)}</strong></td></tr>
    </tbody>
  </table>
  <h2>Dominios Intralaborales</h2>
  <table>
    <thead><tr><th>Dominio</th><th>Puntaje</th><th>Nivel de Riesgo</th></tr></thead>
    <tbody>
      <tr><td>Liderazgo y Relaciones Sociales en el Trabajo</td><td>${ev.domainScores.leadershipScore.toFixed(1)}</td><td>${escapeHtml(ev.domainScores.leadershipLevel)}</td></tr>
      <tr><td>Control sobre el Trabajo</td><td>${ev.domainScores.controlScore.toFixed(1)}</td><td>${escapeHtml(ev.domainScores.controlLevel)}</td></tr>
      <tr><td>Demandas del Trabajo</td><td>${ev.domainScores.demandsScore.toFixed(1)}</td><td>${escapeHtml(ev.domainScores.demandsLevel)}</td></tr>
      <tr><td>Recompensas</td><td>${ev.domainScores.rewardsScore.toFixed(1)}</td><td>${escapeHtml(ev.domainScores.rewardsLevel)}</td></tr>
    </tbody>
  </table>
  <div class="box">
    <strong>Ingreso a SVE Psicosocial:</strong> ${ev.requiresSve ? 'SÍ (Prioritario por riesgo alto/muy alto)' : 'NO (Seguimiento preventivo)'}<br/>
    <strong>Dimensiones Prioritarias:</strong> ${escapeHtml(ev.priorityDimensions.join(' · ') || 'Sin dimensiones críticas')}<br/>
    <strong>Concepto y Recomendaciones:</strong> ${escapeHtml(ev.observations)}
  </div>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ficha-psicosocial-${ev.recordCode.toLowerCase()}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const PsychosocialView: React.FC<PsychosocialViewProps> = ({
  subView,
  evaluations,
  actions,
  orgRoles,
  companyName,
  onNavigate,
  onAddEvaluation,
  onDeleteEvaluation,
  onAddAction,
  onUpdateAction,
  onDeleteAction,
}) => {
  // Filters for evaluations
  const [searchEval, setSearchEval] = useState('');
  const [formFilter, setFormFilter] = useState<'Todas' | 'Forma A' | 'Forma B'>('Todas');
  const [levelFilter, setLevelFilter] = useState<'Todos' | PsychosocialRiskLevel>('Todos');
  const [onlySve, setOnlySve] = useState(false);

  // Modals for evaluations
  const [selectedEval, setSelectedEval] = useState<PsychosocialEvaluation | null>(null);
  const [showNewEvalModal, setShowNewEvalModal] = useState(false);

  // New evaluation form state
  const [newRoleId, setNewRoleId] = useState<string>(orgRoles[0]?.id ?? 'role-parrillero');
  const [newWorkerName, setNewWorkerName] = useState(orgRoles[0]?.assignedPerson ?? '');
  const [newDocumentId, setNewDocumentId] = useState('CC 1.019.224.510');
  const [newRoleTitle, setNewRoleTitle] = useState(orgRoles[0]?.title ?? 'Parrillero');
  const [newArea, setNewArea] = useState('Operación Gastrobar');
  const [newFormType, setNewFormType] = useState<PsychosocialFormType>(
    'Forma A (Jefes / Profesionales)'
  );
  const [newEvalDate, setNewEvalDate] = useState(new Date().toISOString().slice(0, 10));
  const [newPsychName, setNewPsychName] = useState('Dra. Camila Restrepo');
  const [newPsychLic, setNewPsychLic] = useState('Lic. SST 4491-2021');
  const [newLeadScore, setNewLeadScore] = useState(22);
  const [newControlScore, setNewControlScore] = useState(28);
  const [newDemandsScore, setNewDemandsScore] = useState(44);
  const [newRewardsScore, setNewRewardsScore] = useState(18);
  const [newExtraScore, setNewExtraScore] = useState(21);
  const [newStressScore, setNewStressScore] = useState(16);
  const [newPriorityDim, setNewPriorityDim] = useState(
    'Demandas cuantitativas · Turnos nocturnos'
  );
  const [newObservations, setNewObservations] = useState('');

  // Filters for interventions
  const [searchAction, setSearchAction] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todas' | PsychosocialInterventionStatus>(
    'Todas'
  );
  const [domainFilter, setDomainFilter] = useState<'Todos' | PsychosocialInterventionDomain>(
    'Todos'
  );

  // Modals for interventions
  const [showNewActionModal, setShowNewActionModal] = useState(false);
  const [followUpAction, setFollowUpAction] = useState<PsychosocialInterventionAction | null>(
    null
  );
  const [draftFollowStatus, setDraftFollowStatus] =
    useState<PsychosocialInterventionStatus>('En Ejecución');
  const [draftFollowProgress, setDraftFollowProgress] = useState(50);
  const [draftFollowParticipants, setDraftFollowParticipants] = useState(5);
  const [draftFollowNotes, setDraftFollowNotes] = useState('');

  // New action form state
  const [actTitle, setActTitle] = useState('');
  const [actDomain, setActDomain] =
    useState<PsychosocialInterventionDomain>('Demandas del Trabajo');
  const [actType, setActType] =
    useState<PsychosocialInterventionType>('Intervención Secundaria');
  const [actTargetRisk, setActTargetRisk] = useState<PsychosocialRiskLevel>('Riesgo alto');
  const [actLinkedIds, setActLinkedIds] = useState<string[]>([]);
  const [actDesc, setActDesc] = useState('');
  const [actResp, setActResp] = useState('Responsable SG-SST / Administrador');
  const [actStart, setActStart] = useState(new Date().toISOString().slice(0, 10));
  const [actDue, setActDue] = useState('2027-02-15');
  const [actParticipants, setActParticipants] = useState(6);
  const [actNotes, setActNotes] = useState('');

  const liveEvalPreview = computePsychosocialEvaluation({
    formType: newFormType,
    leadershipScore: newLeadScore,
    controlScore: newControlScore,
    demandsScore: newDemandsScore,
    rewardsScore: newRewardsScore,
    extralaboralScore: newExtraScore,
    stressScore: newStressScore,
    evaluationDate: newEvalDate,
  });

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv =
      '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSelectRolePreset = (roleId: string) => {
    setNewRoleId(roleId);
    const found = orgRoles.find((r) => r.id === roleId);
    if (!found) return;
    setNewWorkerName(found.assignedPerson);
    setNewRoleTitle(found.title);
    const isFormaA =
      found.hierarchyLevel === 'Nivel Directivo' ||
      found.hierarchyLevel === 'Asesoría / Staff' ||
      found.hierarchyLevel === 'Nivel Administrativo' ||
      found.hierarchyLevel === 'Supervisión y Jefaturas';
    setNewFormType(
      isFormaA
        ? 'Forma A (Jefes / Profesionales)'
        : 'Forma B (Auxiliares / Operativos)'
    );
  };

  const handleSubmitNewEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkerName.trim() || !newRoleTitle.trim()) return;
    const nextNumber = evaluations.length + 1;
    const code = `PSI-${new Date().getFullYear()}-${String(nextNumber).padStart(3, '0')}`;
    const dimensions = newPriorityDim
      .split('·')
      .map((s) => s.trim())
      .filter(Boolean);

    onAddEvaluation({
      recordCode: code,
      workerName: newWorkerName.trim(),
      documentId: newDocumentId.trim() || 'CC Sin registro',
      roleTitle: newRoleTitle.trim(),
      area: newArea.trim() || 'Operación Gastrobar',
      formType: newFormType,
      evaluationDate: newEvalDate,
      nextEvaluationDate: liveEvalPreview.nextEvaluationDate,
      psychologistName: newPsychName.trim() || 'Psicólogo Especialista SST',
      psychologistLicense: newPsychLic.trim() || 'Lic. SST Vigente',
      intralaboralScore: liveEvalPreview.intralaboralScore,
      intralaboralLevel: liveEvalPreview.intralaboralLevel,
      extralaboralScore: Number(newExtraScore.toFixed(1)),
      extralaboralLevel: liveEvalPreview.extralaboralLevel,
      generalScore: liveEvalPreview.generalScore,
      generalLevel: liveEvalPreview.generalLevel,
      stressScore: Number(newStressScore.toFixed(1)),
      stressLevel: liveEvalPreview.stressLevel,
      domainScores: liveEvalPreview.domainScores,
      priorityDimensions:
        dimensions.length > 0 ? dimensions : ['Seguimiento estándar de condiciones del puesto'],
      requiresSve: liveEvalPreview.requiresSve,
      observations:
        newObservations.trim() ||
        'Evaluación oficial registrada conforme a la Batería de Riesgos Psicosociales (Res. 2764 de 2022).',
    });

    setNewObservations('');
    setShowNewEvalModal(false);
  };

  const openActionModalFromEvaluation = (ev: PsychosocialEvaluation) => {
    setActTitle(`Intervención Psicosocial · ${ev.roleTitle} (${ev.workerName})`);
    // Pick highest risk domain
    const domainCandidates: {
      domain: PsychosocialInterventionDomain;
      score: number;
    }[] = [
      { domain: 'Demandas del Trabajo', score: ev.domainScores.demandsScore },
      { domain: 'Control sobre el Trabajo', score: ev.domainScores.controlScore },
      { domain: 'Liderazgo y Relaciones Sociales', score: ev.domainScores.leadershipScore },
      { domain: 'Recompensas', score: ev.domainScores.rewardsScore },
      { domain: 'Factores Extralaborales', score: ev.extralaboralScore },
      { domain: 'Manejo del Estrés', score: ev.stressScore * 1.4 },
    ];
    domainCandidates.sort((a, b) => b.score - a.score);
    setActDomain(domainCandidates[0].domain);
    setActType(ev.requiresSve ? 'Vigilancia Epidemiológica (SVE)' : 'Prevención Primaria');
    setActTargetRisk(ev.generalLevel);
    setActLinkedIds([ev.id]);
    setActDesc(
      `Plan de intervención enfocado en: ${ev.priorityDimensions.join(', ')}. ${ev.observations}`
    );
    setActParticipants(1);
    setActNotes(`Acción generada desde evaluación oficial ${ev.recordCode}.`);
    setSelectedEval(null);
    onNavigate('psico-intervencion');
    setShowNewActionModal(true);
  };

  const openActionFromProtocol = (proto: (typeof OFFICIAL_MINTRABAJO_PROTOCOLS)[number]) => {
    setActTitle(proto.title);
    setActDomain(proto.targetDomain);
    setActType(proto.interventionType);
    setActTargetRisk(proto.targetRiskLevel);
    setActDesc(proto.description);
    setActResp(proto.responsible);
    setActLinkedIds([]);
    setActParticipants(6);
    setActNotes('Basado en protocolo oficial de intervención psicosocial del MinTrabajo.');
    setShowNewActionModal(true);
  };

  const handleSubmitNewAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    const nextCode = `INT-PSI-${String(actions.length + 1).padStart(2, '0')}`;
    onAddAction({
      code: nextCode,
      title: actTitle.trim(),
      targetDomain: actDomain,
      interventionType: actType,
      targetRiskLevel: actTargetRisk,
      linkedEvaluationIds: actLinkedIds,
      description:
        actDesc.trim() || 'Acción preventiva/correctiva sobre factores psicosociales.',
      responsible: actResp.trim() || 'Responsable SG-SST',
      startDate: actStart,
      dueDate: actDue,
      progressPercent: 10,
      status: 'Pendiente',
      participantsCount: Math.max(1, actParticipants),
      followUpNotes: actNotes.trim() || 'Acción creada y programada en el cronograma SST.',
      lastFollowUpDate: new Date().toISOString().slice(0, 10),
    });
    setActTitle('');
    setActDesc('');
    setActNotes('');
    setActLinkedIds([]);
    setShowNewActionModal(false);
  };

  const openFollowUpModal = (action: PsychosocialInterventionAction) => {
    setFollowUpAction(action);
    setDraftFollowStatus(action.status);
    setDraftFollowProgress(action.progressPercent);
    setDraftFollowParticipants(action.participantsCount);
    setDraftFollowNotes(action.followUpNotes);
  };

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpAction) return;
    const normalizedStatus: PsychosocialInterventionStatus =
      draftFollowProgress >= 100 ? 'Cerrada / Eficaz' : draftFollowStatus;
    onUpdateAction({
      ...followUpAction,
      status: normalizedStatus,
      progressPercent: normalizedStatus === 'Cerrada / Eficaz' ? 100 : draftFollowProgress,
      participantsCount: Math.max(1, draftFollowParticipants),
      followUpNotes: draftFollowNotes.trim() || followUpAction.followUpNotes,
      lastFollowUpDate: new Date().toISOString().slice(0, 10),
    });
    setFollowUpAction(null);
  };

  const renderSubNav = () => (
    <div className="rounded-xl border border-zinc-200 bg-white p-2 flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => onNavigate('psico-evaluaciones')}
        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
          subView === 'psico-evaluaciones'
            ? 'bg-orange-600 text-white shadow-sm'
            : 'bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
        }`}
      >
        1. Evaluaciones Oficiales y Niveles de Riesgo
      </button>
      <button
        type="button"
        onClick={() => onNavigate('psico-intervencion')}
        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
          subView === 'psico-intervencion'
            ? 'bg-orange-600 text-white shadow-sm'
            : 'bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
        }`}
      >
        2. Intervención, Prevención y Seguimiento
      </button>
    </div>
  );

  // =========================================================================
  // SUB-VIEW 1: EVALUACIONES OFICIALES Y NIVELES DE RIESGO
  // =========================================================================
  if (subView === 'psico-evaluaciones') {
    const highPriorityCount = evaluations.filter(
      (e) => e.generalLevel === 'Riesgo muy alto' || e.generalLevel === 'Riesgo alto'
    ).length;
    const sveCount = evaluations.filter((e) => e.requiresSve).length;
    const avgGeneralScore =
      evaluations.length > 0
        ? (
            evaluations.reduce((sum, ev) => sum + ev.generalScore, 0) / evaluations.length
          ).toFixed(1)
        : '0.0';

    const avgDomain = {
      leadership:
        evaluations.length > 0
          ? Number(
              (
                evaluations.reduce((s, e) => s + e.domainScores.leadershipScore, 0) /
                evaluations.length
              ).toFixed(1)
            )
          : 0,
      control:
        evaluations.length > 0
          ? Number(
              (
                evaluations.reduce((s, e) => s + e.domainScores.controlScore, 0) /
                evaluations.length
              ).toFixed(1)
            )
          : 0,
      demands:
        evaluations.length > 0
          ? Number(
              (
                evaluations.reduce((s, e) => s + e.domainScores.demandsScore, 0) /
                evaluations.length
              ).toFixed(1)
            )
          : 0,
      rewards:
        evaluations.length > 0
          ? Number(
              (
                evaluations.reduce((s, e) => s + e.domainScores.rewardsScore, 0) /
                evaluations.length
              ).toFixed(1)
            )
          : 0,
      extralaboral:
        evaluations.length > 0
          ? Number(
              (
                evaluations.reduce((s, e) => s + e.extralaboralScore, 0) / evaluations.length
              ).toFixed(1)
            )
          : 0,
      stress:
        evaluations.length > 0
          ? Number(
              (evaluations.reduce((s, e) => s + e.stressScore, 0) / evaluations.length).toFixed(1)
            )
          : 0,
    };

    const filteredEvals = evaluations.filter((ev) => {
      const q = searchEval.toLowerCase();
      const matchesSearch =
        ev.workerName.toLowerCase().includes(q) ||
        ev.roleTitle.toLowerCase().includes(q) ||
        ev.documentId.toLowerCase().includes(q) ||
        ev.recordCode.toLowerCase().includes(q) ||
        ev.area.toLowerCase().includes(q);
      const matchesForm =
        formFilter === 'Todas' || ev.formType.startsWith(formFilter);
      const matchesLevel =
        levelFilter === 'Todos' || ev.generalLevel === levelFilter;
      const matchesSve = !onlySve || ev.requiresSve;
      return matchesSearch && matchesForm && matchesLevel && matchesSve;
    });

    return (
      <div className="space-y-6">
        {renderSubNav()}

        {/* Hero Banner */}
        <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-orange-100">
                Resolución 2764 de 2022 · Batería Oficial MinTrabajo
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold">
                Batería de Riesgos Psicosociales
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-orange-50">
                Registra y consulta resultados oficiales de Forma A y Forma B (Intralaboral, Extralaboral y Estrés), clasifica los 5 niveles de riesgo y activa el SVE Psicosocial.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'bateria-riesgos-psicosociales-palos-llanos.csv',
                    [
                      'Código',
                      'Trabajador',
                      'Documento',
                      'Cargo',
                      'Área',
                      'Instrumento',
                      'Fecha Evaluación',
                      'Próxima Evaluación',
                      'Puntaje Intralaboral',
                      'Nivel Intralaboral',
                      'Puntaje Extralaboral',
                      'Nivel Extralaboral',
                      'Puntaje General',
                      'Nivel General',
                      'Puntaje Estrés',
                      'Nivel Estrés',
                      'Requiere SVE',
                      'Psicólogo SST',
                    ],
                    filteredEvals.map((e) => [
                      e.recordCode,
                      e.workerName,
                      e.documentId,
                      e.roleTitle,
                      e.area,
                      e.formType,
                      e.evaluationDate,
                      e.nextEvaluationDate,
                      e.intralaboralScore,
                      e.intralaboralLevel,
                      e.extralaboralScore,
                      e.extralaboralLevel,
                      e.generalScore,
                      e.generalLevel,
                      e.stressScore,
                      e.stressLevel,
                      e.requiresSve ? 'Sí' : 'No',
                      `${e.psychologistName} (${e.psychologistLicense})`,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Exportar CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNewEvalModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-orange-700 hover:bg-orange-50 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Registrar Evaluación Oficial</span>
              </button>
            </div>
          </div>
        </section>

        {/* 4 KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="text-xs font-medium text-zinc-500">Evaluaciones Oficiales</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-zinc-900">
              {evaluations.length}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              Forma A y Forma B registradas
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="text-xs font-medium text-zinc-500">Riesgo Alto / Muy Alto</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-red-700">
              {highPriorityCount}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              Medición anual obligatoria
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="text-xs font-medium text-zinc-500">Ingreso a SVE Psicosocial</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-orange-700">
              {sveCount}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              Vigilancia epidemiológica activa
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="text-xs font-medium text-zinc-500">Puntaje Promedio General</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-zinc-900">
              {avgGeneralScore}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              Escala transformada 0 a 100
            </div>
          </div>
        </section>

        {/* Risk Distribution & Domains Diagnostic */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Distribución por Nivel de Riesgo General
                </h3>
                <p className="text-xs text-zinc-500">
                  Haz clic en un nivel para filtrar la tabla de evaluaciones
                </p>
              </div>
              {levelFilter !== 'Todos' && (
                <button
                  type="button"
                  onClick={() => setLevelFilter('Todos')}
                  className="text-xs font-semibold text-orange-700 hover:text-orange-800 whitespace-nowrap"
                >
                  Ver todos
                </button>
              )}
            </div>

            <div className="space-y-3">
              {ALL_RISK_LEVELS.map((lvl) => {
                const count = evaluations.filter((e) => e.generalLevel === lvl).length;
                const pct =
                  evaluations.length > 0 ? Math.round((count / evaluations.length) * 100) : 0;
                const meta = getRiskLevelColorMeta(lvl);
                const isSelected = levelFilter === lvl;

                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(isSelected ? 'Todos' : lvl)}
                    className={`w-full text-left rounded-lg border p-2.5 transition-colors ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50/70'
                        : 'border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={meta.textClass}>{lvl}</span>
                      <span className="font-mono tabular-nums text-zinc-700">
                        {count} trab. · {pct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full rounded-sm bg-zinc-200 overflow-hidden">
                      <div
                        className={`h-full ${meta.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Perfil Promedio por Dominio y Cuestionario
                </h3>
                <p className="text-xs text-zinc-500">
                  Puntaje transformado promedio del personal evaluado (0–100)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('psico-intervencion')}
                className="text-xs font-semibold text-orange-700 hover:text-orange-800 whitespace-nowrap"
              >
                Ir a Intervención
              </button>
            </div>

            <div className="space-y-3">
              {[
                {
                  label: 'Dominio 1 · Liderazgo y Relaciones Sociales',
                  score: avgDomain.leadership,
                  bar: 'bg-orange-500',
                },
                {
                  label: 'Dominio 2 · Control sobre el Trabajo',
                  score: avgDomain.control,
                  bar: 'bg-amber-500',
                },
                {
                  label: 'Dominio 3 · Demandas del Trabajo (Picos y Turnos)',
                  score: avgDomain.demands,
                  bar: 'bg-red-700',
                },
                {
                  label: 'Dominio 4 · Recompensas y Reconocimiento',
                  score: avgDomain.rewards,
                  bar: 'bg-emerald-600',
                },
                {
                  label: 'Cuestionario Factores Extralaborales',
                  score: avgDomain.extralaboral,
                  bar: 'bg-orange-600',
                },
                {
                  label: 'Cuestionario de Síntomas de Estrés',
                  score: avgDomain.stress,
                  bar: 'bg-red-600',
                },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-700 truncate pr-2">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-zinc-900 shrink-0">
                      {item.score.toFixed(1)} pts
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-sm bg-zinc-100 overflow-hidden">
                    <div
                      className={`h-full ${item.bar}`}
                      style={{ width: `${Math.min(100, item.score)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Search & Filters + Official Evaluations Table */}
        <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
          <div className="p-4 border-b border-zinc-200 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchEval}
                onChange={(e) => setSearchEval(e.target.value)}
                placeholder="Buscar por trabajador, cargo, cédula, área o código..."
                className="w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-orange-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                {(['Todas', 'Forma A', 'Forma B'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormFilter(f)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      formFilter === f
                        ? 'bg-white text-orange-700 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <select
                value={levelFilter}
                onChange={(e) =>
                  setLevelFilter(e.target.value as 'Todos' | PsychosocialRiskLevel)
                }
                aria-label="Filtrar por nivel de riesgo"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 focus:border-orange-600 focus:outline-none"
              >
                <option value="Todos">Todos los niveles</option>
                {ALL_RISK_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlySve((v) => !v)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  onlySve
                    ? 'border-red-600 bg-red-50 text-red-700'
                    : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                {onlySve ? 'Mostrando Solo SVE' : 'Filtrar SVE Prioritario'}
              </button>
            </div>
          </div>

          {filteredEvals.length === 0 ? (
            <div className="p-10 text-center">
              <ClipboardList className="h-8 w-8 text-zinc-300 mx-auto" />
              <p className="mt-2 text-sm font-semibold text-zinc-800">
                No hay evaluaciones que coincidan con los filtros
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Ajusta los filtros de búsqueda o registra una nueva evaluación oficial de la batería.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchEval('');
                  setFormFilter('Todas');
                  setLevelFilter('Todos');
                  setOnlySve(false);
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
                    <th className="py-3 px-4">Código / Fecha</th>
                    <th className="py-3 px-4">Trabajador y Cargo</th>
                    <th className="py-3 px-4 text-right">Intralaboral</th>
                    <th className="py-3 px-4 text-right">Extralaboral</th>
                    <th className="py-3 px-4 text-right">Estrés</th>
                    <th className="py-3 px-4">Riesgo General</th>
                    <th className="py-3 px-4">SVE / Vigencia</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-xs">
                  {filteredEvals.map((ev) => {
                    const generalMeta = getRiskLevelColorMeta(ev.generalLevel);
                    const intraMeta = getRiskLevelColorMeta(ev.intralaboralLevel);
                    const extraMeta = getRiskLevelColorMeta(ev.extralaboralLevel);
                    const stressMeta = getRiskLevelColorMeta(ev.stressLevel);

                    return (
                      <tr key={ev.id} className="hover:bg-zinc-50/80">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono tabular-nums font-semibold text-zinc-900">
                            {ev.recordCode}
                          </div>
                          <div className="font-mono tabular-nums text-[11px] text-zinc-500">
                            {ev.evaluationDate}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-zinc-900">{ev.workerName}</div>
                          <div className="text-[11px] text-zinc-500">
                            {ev.roleTitle} · {ev.formType.startsWith('Forma A') ? 'Forma A' : 'Forma B'} · {ev.documentId}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="font-mono tabular-nums font-bold text-zinc-900">
                            {ev.intralaboralScore.toFixed(1)}
                          </div>
                          <div className={`text-[11px] font-semibold ${intraMeta.textClass}`}>
                            {intraMeta.shortLabel}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="font-mono tabular-nums font-bold text-zinc-900">
                            {ev.extralaboralScore.toFixed(1)}
                          </div>
                          <div className={`text-[11px] font-semibold ${extraMeta.textClass}`}>
                            {extraMeta.shortLabel}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="font-mono tabular-nums font-bold text-zinc-900">
                            {ev.stressScore.toFixed(1)}
                          </div>
                          <div className={`text-[11px] font-semibold ${stressMeta.textClass}`}>
                            {stressMeta.shortLabel}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className={`inline-flex items-center gap-1.5 font-semibold ${generalMeta.textClass}`}>
                            {ev.generalLevel === 'Riesgo muy alto' ||
                            ev.generalLevel === 'Riesgo alto' ? (
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span>{ev.generalLevel}</span>
                          </div>
                          <div className="font-mono tabular-nums text-[11px] text-zinc-500">
                            Total {ev.generalScore.toFixed(1)} pts
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div
                            className={`font-semibold ${
                              ev.requiresSve ? 'text-red-700' : 'text-zinc-700'
                            }`}
                          >
                            {ev.requiresSve ? 'SVE Prioritario' : 'Preventivo'}
                          </div>
                          <div className="font-mono tabular-nums text-[11px] text-zinc-500">
                            Próx: {ev.nextEvaluationDate}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedEval(ev)}
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                            >
                              <Eye className="h-3.5 w-3.5 text-orange-600" />
                              <span>Ficha</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openActionModalFromEvaluation(ev)}
                              className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" />
                              <span>Intervenir</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEvaluation(ev.id)}
                              aria-label={`Eliminar evaluación ${ev.recordCode}`}
                              className="inline-flex items-center justify-center rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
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

        {/* Modal: Nueva Evaluación Oficial */}
        {showNewEvalModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
            <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-zinc-200">
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-zinc-900">
                    Registrar Evaluación Oficial · Batería Psicosocial
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Cálculo automático según baremos de Forma A y Forma B (Resolución 2764 de 2022)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewEvalModal(false)}
                  aria-label="Cerrar formulario"
                  className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitNewEvaluation} className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Seleccionar Cargo del Organigrama
                    </label>
                    <select
                      value={newRoleId}
                      onChange={(e) => handleSelectRolePreset(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    >
                      {orgRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} ({r.assignedPerson})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Instrumento Aplicado
                    </label>
                    <select
                      value={newFormType}
                      onChange={(e) =>
                        setNewFormType(e.target.value as PsychosocialFormType)
                      }
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    >
                      <option value="Forma A (Jefes / Profesionales)">
                        Forma A (Jefes / Profesionales)
                      </option>
                      <option value="Forma B (Auxiliares / Operativos)">
                        Forma B (Auxiliares / Operativos)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Nombre Completo del Trabajador
                    </label>
                    <input
                      type="text"
                      required
                      value={newWorkerName}
                      onChange={(e) => setNewWorkerName(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Documento de Identidad
                    </label>
                    <input
                      type="text"
                      value={newDocumentId}
                      onChange={(e) => setNewDocumentId(e.target.value)}
                      placeholder="CC 1.000.000.000"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Cargo Evaluado
                    </label>
                    <input
                      type="text"
                      required
                      value={newRoleTitle}
                      onChange={(e) => setNewRoleTitle(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Área / Proceso
                    </label>
                    <input
                      type="text"
                      value={newArea}
                      onChange={(e) => setNewArea(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Psicólogo Especialista SST
                    </label>
                    <input
                      type="text"
                      value={newPsychName}
                      onChange={(e) => setNewPsychName(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Licencia SST
                      </label>
                      <input
                        type="text"
                        value={newPsychLic}
                        onChange={(e) => setNewPsychLic(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Fecha Evaluación
                      </label>
                      <input
                        type="date"
                        value={newEvalDate}
                        onChange={(e) => setNewEvalDate(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Scores Sliders */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-4">
                  <div className="text-xs font-bold text-zinc-800">
                    Puntajes Transformados Oficiales (0 a 100)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        label: 'Liderazgo y Relaciones Sociales',
                        val: newLeadScore,
                        set: setNewLeadScore,
                        level: liveEvalPreview.domainScores.leadershipLevel,
                      },
                      {
                        label: 'Control sobre el Trabajo',
                        val: newControlScore,
                        set: setNewControlScore,
                        level: liveEvalPreview.domainScores.controlLevel,
                      },
                      {
                        label: 'Demandas del Trabajo',
                        val: newDemandsScore,
                        set: setNewDemandsScore,
                        level: liveEvalPreview.domainScores.demandsLevel,
                      },
                      {
                        label: 'Recompensas',
                        val: newRewardsScore,
                        set: setNewRewardsScore,
                        level: liveEvalPreview.domainScores.rewardsLevel,
                      },
                      {
                        label: 'Cuestionario Extralaboral',
                        val: newExtraScore,
                        set: setNewExtraScore,
                        level: liveEvalPreview.extralaboralLevel,
                      },
                      {
                        label: 'Cuestionario de Estrés',
                        val: newStressScore,
                        set: setNewStressScore,
                        level: liveEvalPreview.stressLevel,
                      },
                    ].map((field) => {
                      const meta = getRiskLevelColorMeta(field.level);
                      return (
                        <div key={field.label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-zinc-700">{field.label}</span>
                            <span className={`font-mono tabular-nums font-bold ${meta.textClass}`}>
                              {field.val.toFixed(1)} · {meta.shortLabel}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={0.5}
                            value={field.val}
                            onChange={(e) => field.set(Number(e.target.value))}
                            className="w-full accent-orange-600"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Automatic Baremo Result */}
                <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-orange-800">
                        Resultado Automático Consolidado ({newFormType.startsWith('Forma A') ? 'Baremo Forma A' : 'Baremo Forma B'})
                      </div>
                      <div className="mt-1 text-xs text-zinc-700">
                        Intralaboral:{' '}
                        <strong className="font-mono tabular-nums">
                          {liveEvalPreview.intralaboralScore}
                        </strong>{' '}
                        ({liveEvalPreview.intralaboralLevel}) · General:{' '}
                        <strong className="font-mono tabular-nums">
                          {liveEvalPreview.generalScore}
                        </strong>{' '}
                        ({liveEvalPreview.generalLevel})
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-xs font-bold ${
                          liveEvalPreview.requiresSve ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {liveEvalPreview.requiresSve
                          ? 'Requiere Ingreso a SVE Psicosocial'
                          : 'Seguimiento Preventivo Estándar'}
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-zinc-600">
                        Próxima medición: {liveEvalPreview.nextEvaluationDate}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Dimensiones Críticas Identificadas (separadas por ·)
                    </label>
                    <input
                      type="text"
                      value={newPriorityDim}
                      onChange={(e) => setNewPriorityDim(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Concepto Técnico y Recomendaciones de Intervención
                    </label>
                    <textarea
                      rows={3}
                      value={newObservations}
                      onChange={(e) => setNewObservations(e.target.value)}
                      placeholder="Ej. Priorizar pausas activas, revisión de carga en picos de fin de semana..."
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200">
                  <button
                    type="button"
                    onClick={() => setShowNewEvalModal(false)}
                    className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-700"
                  >
                    Guardar Evaluación Oficial
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Ficha Oficial Detallada */}
        {selectedEval && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
            <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-zinc-200">
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
                <div>
                  <div className="text-xs font-mono tabular-nums font-semibold text-orange-700">
                    {selectedEval.recordCode} · {selectedEval.evaluationDate}
                  </div>
                  <h3 className="font-display text-lg font-bold text-zinc-900">
                    {selectedEval.workerName} — {selectedEval.roleTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEval(null)}
                  aria-label="Cerrar ficha"
                  className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-zinc-50 rounded-xl border border-zinc-200 p-4">
                  <div>
                    <div className="text-zinc-500">Documento y Área</div>
                    <div className="font-semibold text-zinc-900 mt-0.5">
                      {selectedEval.documentId} · {selectedEval.area}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Instrumento Oficial</div>
                    <div className="font-semibold text-zinc-900 mt-0.5">
                      {selectedEval.formType}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Psicólogo Evaluador</div>
                    <div className="font-semibold text-zinc-900 mt-0.5">
                      {selectedEval.psychologistName} ({selectedEval.psychologistLicense})
                    </div>
                  </div>
                </div>

                {/* 4 Summary Score Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    {
                      title: 'Intralaboral',
                      score: selectedEval.intralaboralScore,
                      level: selectedEval.intralaboralLevel,
                    },
                    {
                      title: 'Extralaboral',
                      score: selectedEval.extralaboralScore,
                      level: selectedEval.extralaboralLevel,
                    },
                    {
                      title: 'Total General',
                      score: selectedEval.generalScore,
                      level: selectedEval.generalLevel,
                    },
                    {
                      title: 'Estrés',
                      score: selectedEval.stressScore,
                      level: selectedEval.stressLevel,
                    },
                  ].map((card) => {
                    const meta = getRiskLevelColorMeta(card.level);
                    return (
                      <div
                        key={card.title}
                        className={`rounded-xl border p-3 ${meta.surfaceClass}`}
                      >
                        <div className="text-[11px] font-semibold text-zinc-600">
                          {card.title}
                        </div>
                        <div className="mt-1 font-mono tabular-nums text-xl font-bold text-zinc-900">
                          {card.score.toFixed(1)}
                        </div>
                        <div className={`mt-0.5 text-xs font-bold ${meta.textClass}`}>
                          {card.level}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 4 Intralaboral Domains */}
                <div className="rounded-xl border border-zinc-200 p-4 space-y-3">
                  <h4 className="text-xs font-bold text-zinc-800">
                    Desglose de Dominios Intralaborales
                  </h4>
                  {[
                    {
                      name: 'Liderazgo y Relaciones Sociales en el Trabajo',
                      score: selectedEval.domainScores.leadershipScore,
                      level: selectedEval.domainScores.leadershipLevel,
                    },
                    {
                      name: 'Control sobre el Trabajo',
                      score: selectedEval.domainScores.controlScore,
                      level: selectedEval.domainScores.controlLevel,
                    },
                    {
                      name: 'Demandas del Trabajo',
                      score: selectedEval.domainScores.demandsScore,
                      level: selectedEval.domainScores.demandsLevel,
                    },
                    {
                      name: 'Recompensas',
                      score: selectedEval.domainScores.rewardsScore,
                      level: selectedEval.domainScores.rewardsLevel,
                    },
                  ].map((dom) => {
                    const meta = getRiskLevelColorMeta(dom.level);
                    return (
                      <div key={dom.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-zinc-700">{dom.name}</span>
                          <span className={`font-mono tabular-nums font-bold ${meta.textClass}`}>
                            {dom.score.toFixed(1)} · {dom.level}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-sm bg-zinc-100 overflow-hidden">
                          <div
                            className={`h-full ${meta.barClass}`}
                            style={{ width: `${Math.min(100, dom.score)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Priority dimensions & observations */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2 text-xs">
                  <div>
                    <span className="font-bold text-zinc-800">Dimensiones Prioritarias: </span>
                    <span className="text-zinc-700">
                      {selectedEval.priorityDimensions.join(' · ')}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-zinc-800">Concepto Técnico SST: </span>
                    <span className="text-zinc-700">{selectedEval.observations}</span>
                  </div>
                  <div className="font-mono tabular-nums text-[11px] text-zinc-500 pt-1">
                    Próxima aplicación obligatoria (Res. 2764/2022): {selectedEval.nextEvaluationDate} · SVE:{' '}
                    {selectedEval.requiresSve ? 'Sí (Prioritario)' : 'No'}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-200">
                  <button
                    type="button"
                    onClick={() => downloadEvaluationSheetHtml(selectedEval, companyName)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                  >
                    <FileText className="h-4 w-4 text-orange-600" />
                    <span>Descargar Ficha (.HTML)</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedEval(null)}
                      className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      Cerrar
                    </button>
                    <button
                      type="button"
                      onClick={() => openActionModalFromEvaluation(selectedEval)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      <span>Crear Acción de Intervención</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SUB-VIEW 2: SEGUIMIENTO DE ACCIONES DE INTERVENCIÓN Y PREVENCIÓN
  // =========================================================================
  const totalActions = actions.length;
  const activeActions = actions.filter((a) => a.status === 'En Ejecución').length;
  const closedActions = actions.filter((a) => a.status === 'Cerrada / Eficaz').length;
  const avgProgress =
    totalActions > 0
      ? Math.round(actions.reduce((sum, a) => sum + a.progressPercent, 0) / totalActions)
      : 0;

  const filteredActions = actions.filter((a) => {
    const q = searchAction.toLowerCase();
    const matchesSearch =
      a.title.toLowerCase().includes(q) ||
      a.code.toLowerCase().includes(q) ||
      a.responsible.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'Todas' || a.status === statusFilter;
    const matchesDomain = domainFilter === 'Todos' || a.targetDomain === domainFilter;
    return matchesSearch && matchesStatus && matchesDomain;
  });

  const handleQuickAdvance = (action: PsychosocialInterventionAction) => {
    const nextProgress = Math.min(100, action.progressPercent + 25);
    const nextStatus: PsychosocialInterventionStatus =
      nextProgress >= 100 ? 'Cerrada / Eficaz' : 'En Ejecución';
    onUpdateAction({
      ...action,
      progressPercent: nextProgress,
      status: nextStatus,
      lastFollowUpDate: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="space-y-6">
      {renderSubNav()}

      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-orange-100">
              Plan de Intervención y SVE Psicosocial · Resolución 2764 de 2022
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold">
              Seguimiento de Acciones de Intervención y Prevención
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-orange-50">
              Gestiona medidas preventivas primarias, intervención secundaria y casos en Vigilancia Epidemiológica (SVE) vinculados a las evaluaciones oficiales.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'plan-intervencion-psicosocial-palos-llanos.csv',
                  [
                    'Código',
                    'Acción de Intervención / Prevención',
                    'Dominio Objetivo',
                    'Tipo',
                    'Nivel de Riesgo Objetivo',
                    'Responsable',
                    'Fecha Inicio',
                    'Fecha Límite',
                    'Avance %',
                    'Estado',
                    'Participantes',
                    'Último Seguimiento',
                    'Notas de Seguimiento',
                  ],
                  filteredActions.map((a) => [
                    a.code,
                    a.title,
                    a.targetDomain,
                    a.interventionType,
                    a.targetRiskLevel,
                    a.responsible,
                    a.startDate,
                    a.dueDate,
                    a.progressPercent,
                    a.status,
                    a.participantsCount,
                    a.lastFollowUpDate,
                    a.followUpNotes,
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300/60 bg-orange-700/60 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Exportar Plan CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNewActionModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-orange-700 hover:bg-orange-50 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva Acción de Intervención</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="text-xs font-medium text-zinc-500">Acciones Programadas</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-zinc-900">
            {totalActions}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Prevención, SVE e intervención</div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="text-xs font-medium text-zinc-500">En Ejecución</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-orange-700">
            {activeActions}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Con seguimiento activo</div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="text-xs font-medium text-zinc-500">Cerradas / Eficaces</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-emerald-700">
            {closedActions}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Verificadas con cobertura</div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="text-xs font-medium text-zinc-500">Avance Global del Plan</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-zinc-900">
            {avgProgress}%
          </div>
          <div className="mt-2 h-1.5 w-full rounded-sm bg-zinc-100 overflow-hidden">
            <div className="h-full bg-orange-600" style={{ width: `${avgProgress}%` }} />
          </div>
        </div>
      </section>

      {/* Quick Official MinTrabajo Protocols */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-3">
          <div>
            <h3 className="font-display text-sm font-bold text-zinc-900">
              Protocolos Oficiales de Intervención (MinTrabajo)
            </h3>
            <p className="text-xs text-zinc-500">
              Activa rápidamente un protocolo estándar preconfigurado según el dominio de riesgo
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {OFFICIAL_MINTRABAJO_PROTOCOLS.map((proto) => (
            <button
              key={proto.id}
              type="button"
              onClick={() => openActionFromProtocol(proto)}
              className="text-left rounded-xl border border-zinc-200 bg-zinc-50/60 p-3.5 hover:border-orange-400 hover:bg-orange-50/40 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-[11px] font-semibold text-orange-700">
                  {proto.targetDomain}
                </div>
                <div className="mt-1 text-xs font-bold text-zinc-900 leading-snug">
                  {proto.title}
                </div>
              </div>
              <div className="text-[11px] font-semibold text-zinc-600 flex items-center gap-1">
                <Plus className="h-3.5 w-3.5 text-orange-600" />
                <span>Implementar protocolo</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Filters & Action Tracking List */}
      <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
        <div className="p-4 border-b border-zinc-200 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchAction}
              onChange={(e) => setSearchAction(e.target.value)}
              placeholder="Buscar acción por código, título, responsable..."
              className="w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-orange-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
              {(['Todas', 'Pendiente', 'En Ejecución', 'Cerrada / Eficaz'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-orange-700 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <select
              value={domainFilter}
              onChange={(e) =>
                setDomainFilter(e.target.value as 'Todos' | PsychosocialInterventionDomain)
              }
              aria-label="Filtrar por dominio psicosocial"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 focus:border-orange-600 focus:outline-none"
            >
              <option value="Todos">Todos los dominios</option>
              {ALL_DOMAINS.map((dom) => (
                <option key={dom} value={dom}>
                  {dom}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredActions.length === 0 ? (
          <div className="p-10 text-center">
            <Activity className="h-8 w-8 text-zinc-300 mx-auto" />
            <p className="mt-2 text-sm font-semibold text-zinc-800">
              No se encontraron acciones de intervención con estos filtros
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchAction('');
                setStatusFilter('Todas');
                setDomainFilter('Todos');
              }}
              className="mt-4 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              Ver Todas las Acciones
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {filteredActions.map((action) => {
              const riskMeta = getRiskLevelColorMeta(action.targetRiskLevel);
              const linkedRecords = evaluations.filter((ev) =>
                action.linkedEvaluationIds.includes(ev.id)
              );

              return (
                <div key={action.id} className="p-5 hover:bg-zinc-50/70 space-y-3">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span className="font-mono tabular-nums font-bold text-orange-700">
                          {action.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-zinc-700">
                          {action.interventionType}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{action.targetDomain}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${riskMeta.textClass}`}>
                          Objetivo: {action.targetRiskLevel}
                        </span>
                      </div>
                      <h4 className="font-display text-sm sm:text-base font-bold text-zinc-900">
                        {action.title}
                      </h4>
                      <p className="text-xs text-zinc-600 leading-relaxed max-w-3xl">
                        {action.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                          action.status === 'Cerrada / Eficaz'
                            ? 'text-emerald-700'
                            : action.status === 'En Ejecución'
                              ? 'text-orange-700'
                              : 'text-zinc-600'
                        }`}
                      >
                        {action.status === 'Cerrada / Eficaz' ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : action.status === 'En Ejecución' ? (
                          <Clock className="h-4 w-4" />
                        ) : (
                          <SlidersHorizontal className="h-4 w-4" />
                        )}
                        <span>{action.status}</span>
                      </span>
                    </div>
                  </div>

                  {/* Progress & Follow-up Metadata */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pt-1">
                    <div className="lg:col-span-4 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-600">Avance de ejecución</span>
                        <span className="font-mono tabular-nums font-bold text-zinc-900">
                          {action.progressPercent}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-sm bg-zinc-200 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            action.status === 'Cerrada / Eficaz'
                              ? 'bg-emerald-600'
                              : 'bg-orange-600'
                          }`}
                          style={{ width: `${action.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="lg:col-span-5 text-xs text-zinc-600 space-y-0.5">
                      <div>
                        <strong className="text-zinc-800">Responsable:</strong> {action.responsible}{' '}
                        · <strong className="text-zinc-800">Cobertura:</strong>{' '}
                        <span className="font-mono tabular-nums">{action.participantsCount}</span>{' '}
                        trab.
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-zinc-500">
                        Plazo: {action.startDate} al {action.dueDate} · Último seguimiento:{' '}
                        {action.lastFollowUpDate}
                      </div>
                    </div>

                    <div className="lg:col-span-3 flex flex-wrap items-center justify-start lg:justify-end gap-1.5">
                      {action.status !== 'Cerrada / Eficaz' && (
                        <button
                          type="button"
                          onClick={() => handleQuickAdvance(action)}
                          className="rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 whitespace-nowrap"
                        >
                          +25% Avance
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openFollowUpModal(action)}
                        className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Seguimiento</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAction(action.id)}
                        aria-label={`Eliminar acción ${action.code}`}
                        className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Follow-up notes & linked evaluations */}
                  <div className="rounded-lg bg-zinc-50 border border-zinc-200/80 px-3.5 py-2.5 text-xs text-zinc-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <span className="font-semibold text-zinc-800">Bitácora de seguimiento: </span>
                      <span>{action.followUpNotes}</span>
                    </div>
                    {linkedRecords.length > 0 && (
                      <div className="font-mono tabular-nums text-[11px] text-orange-700 font-semibold shrink-0">
                        Evaluaciones vinculadas:{' '}
                        {linkedRecords.map((r) => r.recordCode).join(', ')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal: Nueva Acción de Intervención */}
      {showNewActionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-zinc-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-zinc-900">
                  Registrar Acción de Intervención o Prevención Psicosocial
                </h3>
                <p className="text-xs text-zinc-500">
                  Vincula la acción a un dominio psicosocial y programa su seguimiento
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewActionModal(false)}
                aria-label="Cerrar modal"
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewAction} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Título de la Acción / Programa
                </label>
                <input
                  type="text"
                  required
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="Ej. Plan de Pausas Activas y Manejo de Estrés en Parrilla"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Dominio Objetivo
                  </label>
                  <select
                    value={actDomain}
                    onChange={(e) =>
                      setActDomain(e.target.value as PsychosocialInterventionDomain)
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  >
                    {ALL_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Tipo de Medida
                  </label>
                  <select
                    value={actType}
                    onChange={(e) =>
                      setActType(e.target.value as PsychosocialInterventionType)
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  >
                    <option value="Prevención Primaria">Prevención Primaria</option>
                    <option value="Intervención Secundaria">Intervención Secundaria</option>
                    <option value="Vigilancia Epidemiológica (SVE)">
                      Vigilancia Epidemiológica (SVE)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Riesgo Priorizado
                  </label>
                  <select
                    value={actTargetRisk}
                    onChange={(e) =>
                      setActTargetRisk(e.target.value as PsychosocialRiskLevel)
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  >
                    {ALL_RISK_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Descripción Operativa de la Intervención
                </label>
                <textarea
                  rows={3}
                  value={actDesc}
                  onChange={(e) => setActDesc(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Responsable de Ejecución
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
                    Trabajadores Cubiertos
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={actParticipants}
                    onChange={(e) => setActParticipants(Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Fecha de Inicio
                  </label>
                  <input
                    type="date"
                    value={actStart}
                    onChange={(e) => setActStart(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Fecha Límite de Cierre
                  </label>
                  <input
                    type="date"
                    value={actDue}
                    onChange={(e) => setActDue(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Evaluaciones Oficiales Vinculadas (opcional)
                </label>
                <div className="max-h-28 overflow-y-auto rounded-lg border border-zinc-200 p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {evaluations.map((ev) => {
                    const checked = actLinkedIds.includes(ev.id);
                    return (
                      <label
                        key={ev.id}
                        className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setActLinkedIds((prev) =>
                              checked ? prev.filter((id) => id !== ev.id) : [...prev, ev.id]
                            )
                          }
                          className="accent-orange-600"
                        />
                        <span className="truncate">
                          {ev.recordCode} · {ev.workerName} ({ev.roleTitle})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nota Inicial de Seguimiento
                </label>
                <input
                  type="text"
                  value={actNotes}
                  onChange={(e) => setActNotes(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setShowNewActionModal(false)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-700"
                >
                  Guardar Acción en Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Actualizar Seguimiento */}
      {followUpAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-zinc-200">
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
              <div>
                <div className="font-mono tabular-nums text-xs font-bold text-orange-700">
                  {followUpAction.code}
                </div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Actualizar Seguimiento de Intervención
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFollowUpAction(null)}
                aria-label="Cerrar seguimiento"
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFollowUp} className="p-6 space-y-4">
              <div className="text-xs font-semibold text-zinc-800">
                {followUpAction.title}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Estado de Ejecución
                  </label>
                  <select
                    value={draftFollowStatus}
                    onChange={(e) => {
                      const next = e.target.value as PsychosocialInterventionStatus;
                      setDraftFollowStatus(next);
                      if (next === 'Cerrada / Eficaz') setDraftFollowProgress(100);
                    }}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="En Ejecución">En Ejecución</option>
                    <option value="Cerrada / Eficaz">Cerrada / Eficaz</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Participantes Alcanzados
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={draftFollowParticipants}
                    onChange={(e) => setDraftFollowParticipants(Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-zinc-700">Porcentaje de Avance</span>
                  <span className="font-mono tabular-nums font-bold text-orange-700">
                    {draftFollowProgress}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={draftFollowProgress}
                  onChange={(e) => setDraftFollowProgress(Number(e.target.value))}
                  className="w-full accent-orange-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Evidencia / Observaciones de Seguimiento
                </label>
                <textarea
                  rows={3}
                  required
                  value={draftFollowNotes}
                  onChange={(e) => setDraftFollowNotes(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setFollowUpAction(null)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-700"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Registrar Seguimiento</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

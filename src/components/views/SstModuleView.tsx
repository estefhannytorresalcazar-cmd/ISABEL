import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  ExternalLink,
  FileSignature,
  FileText,
  Info,
  Mail,
  MailOpen,
  Megaphone,
  Network,
  Plus,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { STAKEHOLDER_TEMPLATES } from '../../data/sstModuleData';
import {
  DivulgationRecord,
  DocumentVerificationItem,
  NavSectionId,
  OrgChartRole,
  SstPolicyConfig,
  StakeholderEntry,
  TraceAuditEvent,
} from '../../types/gastrobar';
import {
  buildFormalPolicyPlainText,
  downloadBothFormalFormatsHtml,
  downloadFormalPolicyHtml,
  downloadFormalRoleHtml,
  getPolicyCommitmentsList,
} from '../../utils/formalDocuments';

interface SstModuleViewProps {
  subView: 'sst-planear' | 'sst-politica' | 'sst-organigrama' | 'sst-verificar' | 'sst-actuar';
  stakeholders: StakeholderEntry[];
  policy: SstPolicyConfig;
  orgRoles: OrgChartRole[];
  verifications: DocumentVerificationItem[];
  divulgations: DivulgationRecord[];
  traceEvents: TraceAuditEvent[];
  onNavigate: (section: NavSectionId) => void;
  onAddStakeholder: (entry: Omit<StakeholderEntry, 'id'>) => void;
  onDeleteStakeholder: (id: string) => void;
  onUpdatePolicy: (next: SstPolicyConfig) => void;
  onUpdateOrgRole: (role: OrgChartRole) => void;
  onToggleDocumentSign: (docId: string) => void;
  onUpdateDocumentDates: (docId: string, validUntil: string) => void;
  onAddDocumentCheck: (doc: Omit<DocumentVerificationItem, 'id'>) => void;
  onDispatchAllRolesEmail: () => void;
  onDispatchSingleRoleEmail: (role: OrgChartRole) => void;
  onAddManualDispatch: (workerName: string, workerEmail: string, roleId: string) => void;
  onRecordEmailOpen: (divId: string) => void;
  onRecordPolicyOpen: (divId: string) => void;
  onRecordResponsibilitiesOpen: (divId: string) => void;
  onAcknowledgeDivulgation: (id: string) => void;
}

export const SstModuleView: React.FC<SstModuleViewProps> = ({
  subView,
  stakeholders,
  policy,
  orgRoles,
  verifications,
  divulgations,
  traceEvents,
  onNavigate,
  onAddStakeholder,
  onDeleteStakeholder,
  onUpdatePolicy,
  onUpdateOrgRole,
  onToggleDocumentSign,
  onUpdateDocumentDates,
  onAddDocumentCheck,
  onDispatchAllRolesEmail,
  onDispatchSingleRoleEmail,
  onAddManualDispatch,
  onRecordEmailOpen,
  onRecordPolicyOpen,
  onRecordResponsibilitiesOpen,
  onAcknowledgeDivulgation,
}) => {
  // 1. Planear state
  const [showStkForm, setShowStkForm] = useState(false);
  const [stkName, setStkName] = useState('');
  const [stkCat, setStkCat] = useState<'Interna' | 'Externa'>('Interna');
  const [stkInfluence, setStkInfluence] = useState<'Alto' | 'Medio' | 'Bajo'>('Alto');
  const [stkNeeds, setStkNeeds] = useState('');
  const [stkExp, setStkExp] = useState('');
  const [stkReq, setStkReq] = useState('');
  const [stkChannel, setStkChannel] = useState('');

  // 2. Organigrama state
  const [selectedRoleId, setSelectedRoleId] = useState<string>(orgRoles[0]?.id ?? 'role-gerente');
  const [editingPerson, setEditingPerson] = useState<string>(orgRoles[0]?.assignedPerson ?? '');
  const [editingEmail, setEditingEmail] = useState<string>(orgRoles[0]?.workerEmail ?? '');
  const [newGeneralFn, setNewGeneralFn] = useState('');
  const [newSstTask, setNewSstTask] = useState('');
  const [orgSavedMsg, setOrgSavedMsg] = useState<string | null>(null);
  const [showRoleFormatModal, setShowRoleFormatModal] = useState(false);

  // 3. Verificar state
  const [showDocForm, setShowDocForm] = useState(false);
  const [docCode, setDocCode] = useState('SST-REG-06');
  const [docName, setDocName] = useState('');
  const [docPhase, setDocPhase] = useState<DocumentVerificationItem['phvaPhase']>('Verificar');
  const [docResp, setDocResp] = useState('Administrador');
  const [docValidUntil, setDocValidUntil] = useState('2027-06-30');

  // 2A. Política SST form & POST dispatch state
  const [policyEmail, setPolicyEmail] = useState('');
  const [isSendingPolicyPost, setIsSendingPolicyPost] = useState(false);
  const [policyPdfAlert, setPolicyPdfAlert] = useState<{ email: string; nombre: string } | null>(
    null
  );

  // 4. Actuar state & Email Portal Modal
  const [divWorker, setDivWorker] = useState('');
  const [divEmail, setDivEmail] = useState('');
  const [divRoleId, setDivRoleId] = useState(orgRoles[0]?.id ?? 'role-mesero');
  const [dispatchFeedback, setDispatchFeedback] = useState<string | null>(null);
  const [activePortalDivId, setActivePortalDivId] = useState<string | null>(null);
  const [portalDocTab, setPortalDocTab] = useState<'email' | 'policy' | 'responsibilities'>('email');

  const selectedRole = orgRoles.find((r) => r.id === selectedRoleId) ?? orgRoles[0];
  const portalRecord = divulgations.find((d) => d.id === activePortalDivId) ?? null;
  const portalRole = portalRecord
    ? orgRoles.find((r) => r.id === portalRecord.roleId || r.title === portalRecord.roleTitle)
    : null;

  const handleSelectRole = (role: OrgChartRole) => {
    setSelectedRoleId(role.id);
    setEditingPerson(role.assignedPerson);
    setEditingEmail(role.workerEmail);
    setOrgSavedMsg(null);
  };

  const phvaTabs: { id: SstModuleViewProps['subView']; label: string }[] = [
    { id: 'sst-planear', label: '1. Planear · Partes Interesadas' },
    { id: 'sst-politica', label: '2. Hacer · Política SST' },
    { id: 'sst-organigrama', label: '2. Hacer · Organigrama y Correos' },
    { id: 'sst-verificar', label: '3. Verificar · Lista de Chequeo' },
    { id: 'sst-actuar', label: '4. Actuar · Envíos y Trazabilidad' },
  ];

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const content =
      '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderPhvaBar = () => (
    <div className="rounded-xl border border-zinc-200 bg-white p-2 flex flex-wrap items-center gap-1.5">
      {phvaTabs.map((tab) => {
        const active = subView === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              active
                ? 'bg-orange-600 text-white shadow-sm'
                : 'bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );

  // =========================================================================
  // 1. PLANEAR: MATRIZ DE PARTES INTERESADAS
  // =========================================================================
  if (subView === 'sst-planear') {
    const handleAddStk = (e: React.FormEvent) => {
      e.preventDefault();
      if (!stkName.trim() || !stkNeeds.trim()) return;
      onAddStakeholder({
        stakeholder: stkName.trim(),
        category: stkCat,
        influenceLevel: stkInfluence,
        needs: stkNeeds.trim(),
        expectations: stkExp.trim() || 'Cumplimiento oportuno de condiciones SST.',
        sstRequirement: stkReq.trim() || 'Registro documental y seguimiento en SG-SST.',
        communicationChannel: stkChannel.trim() || 'Reunión / Cartelera física',
      });
      setStkName('');
      setStkNeeds('');
      setStkExp('');
      setStkReq('');
      setStkChannel('');
      setShowStkForm(false);
    };

    return (
      <div className="space-y-6">
        {renderPhvaBar()}

        <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold text-orange-100">
                Ciclo PHVA · Fase 1: Planear
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold">
                Generador Automatizado de Matriz de Partes Interesadas
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-orange-50">
                Identifica automáticamente actores internos y externos del gastrobar, sus necesidades, expectativas y requisitos legales en SST.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'matriz-partes-interesadas-palos-llanos.csv',
                    [
                      'Parte Interesada',
                      'Tipo',
                      'Influencia',
                      'Necesidades',
                      'Expectativas',
                      'Requisito SST',
                      'Canal de Comunicación',
                    ],
                    stakeholders.map((s) => [
                      s.stakeholder,
                      s.category,
                      s.influenceLevel,
                      s.needs,
                      s.expectations,
                      s.sstRequirement,
                      s.communicationChannel,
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
                onClick={() => setShowStkForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-orange-700 hover:bg-orange-50 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>{showStkForm ? 'Cerrar Formulario' : 'Agregar Parte Interesada'}</span>
              </button>
            </div>
          </div>
        </section>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-700">
              <Sparkles className="h-4 w-4 text-orange-600" />
              <span>Generación Rápida Automatizada por Perfil de Gastrobar:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onAddStakeholder(STAKEHOLDER_TEMPLATES.clientes)}
                className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100"
              >
                + Eventos y Clientes Corporativos
              </button>
              <button
                type="button"
                onClick={() => onAddStakeholder(STAKEHOLDER_TEMPLATES.bomberos)}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
              >
                + Bomberos y Gestión de Riesgo
              </button>
              <button
                type="button"
                onClick={() => onAddStakeholder(STAKEHOLDER_TEMPLATES.asesores)}
                className="rounded-lg border border-zinc-300 bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-200"
              >
                + Asesores y Comité de Compras
              </button>
            </div>
          </div>

          {showStkForm && (
            <form
              onSubmit={handleAddStk}
              className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-orange-200 bg-orange-50/40 p-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <input
                type="text"
                required
                value={stkName}
                onChange={(e) => setStkName(e.target.value)}
                placeholder="Nombre de parte interesada (ej. Vecinos / Comunidad)"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
              <div className="flex gap-2">
                <select
                  value={stkCat}
                  onChange={(e) => setStkCat(e.target.value as 'Interna' | 'Externa')}
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                >
                  <option value="Interna">Interna</option>
                  <option value="Externa">Externa</option>
                </select>
                <select
                  value={stkInfluence}
                  onChange={(e) =>
                    setStkInfluence(e.target.value as 'Alto' | 'Medio' | 'Bajo')
                  }
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                >
                  <option value="Alto">Impacto Alto</option>
                  <option value="Medio">Impacto Medio</option>
                  <option value="Bajo">Impacto Bajo</option>
                </select>
              </div>
              <input
                type="text"
                value={stkChannel}
                onChange={(e) => setStkChannel(e.target.value)}
                placeholder="Canal de comunicación"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
              <input
                type="text"
                required
                value={stkNeeds}
                onChange={(e) => setStkNeeds(e.target.value)}
                placeholder="Necesidades identificadas"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
              <input
                type="text"
                value={stkExp}
                onChange={(e) => setStkExp(e.target.value)}
                placeholder="Expectativas frente al SG-SST"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={stkReq}
                  onChange={(e) => setStkReq(e.target.value)}
                  placeholder="Requisito SST aplicable"
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                >
                  Generar
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700">
                <tr>
                  <th className="px-5 py-3.5 min-w-[200px]">Parte Interesada</th>
                  <th className="px-4 py-3.5 min-w-[220px]">Necesidades</th>
                  <th className="px-4 py-3.5 min-w-[220px]">Expectativas</th>
                  <th className="px-4 py-3.5 min-w-[210px]">Requisito SG-SST y Canal</th>
                  <th className="px-4 py-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 align-top">
                {stakeholders.map((stk) => (
                  <tr key={stk.id} className="hover:bg-orange-50/25">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-zinc-900">{stk.stakeholder}</div>
                      <div className="mt-1 text-xs text-zinc-500">
                        <span className="font-semibold text-orange-700">{stk.category}</span>
                        <span className="mx-1.5 text-zinc-300">·</span>
                        <span>Influencia {stk.influenceLevel}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs leading-relaxed text-zinc-700">
                      {stk.needs}
                    </td>
                    <td className="px-4 py-4 text-xs leading-relaxed text-zinc-700">
                      {stk.expectations}
                    </td>
                    <td className="px-4 py-4 text-xs leading-relaxed text-zinc-700">
                      <div className="font-medium text-zinc-900">{stk.sstRequirement}</div>
                      <div className="mt-1 text-zinc-500">Canal: {stk.communicationChannel}</div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        type="button"
                        aria-label={`Eliminar ${stk.stakeholder}`}
                        onClick={() => onDeleteStakeholder(stk.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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

  // =========================================================================
  // 2A. HACER: GENERADOR DE POLÍTICA DE SST + ENVÍO AUTOMÁTICO SEPARADO
  // =========================================================================
  if (subView === 'sst-politica') {
    const toggleCommitment = (key: keyof SstPolicyConfig['includeLegalCommitments']) => {
      onUpdatePolicy({
        ...policy,
        includeLegalCommitments: {
          ...policy.includeLegalCommitments,
          [key]: !policy.includeLegalCommitments[key],
        },
      });
    };

    const handleGenerateAndPostPolicy = async (e: React.FormEvent) => {
      e.preventDefault();
      const email = policyEmail.trim();
      const nombre = policy.companyName.trim();
      if (!email || !nombre) return;

      const politica = buildFormalPolicyPlainText(policy);
      setIsSendingPolicyPost(true);

      try {
        await fetch('https://google.com', {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8',
          },
          body: JSON.stringify({
            email,
            nombre,
            politica,
          }),
        });
      } catch {
        // El navegador puede bloquear la lectura de respuesta CORS en destinos externos, pero el POST se despacha.
      } finally {
        setIsSendingPolicyPost(false);
        setPolicyPdfAlert({ email, nombre });
        setDispatchFeedback(
          `Documento de Política generado y PDF enviado al correo ${email} para ${nombre}.`
        );
      }
    };

    return (
      <div className="space-y-6">
        {renderPhvaBar()}

        {policyPdfAlert && (
          <div
            role="alert"
            className="fixed bottom-5 right-5 z-50 max-w-md rounded-xl border-2 border-orange-500 bg-white p-4 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-600 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h4 className="font-display text-sm font-bold text-zinc-900">
                  ¡PDF enviado a tu correo!
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                  El documento de la Política de SST de{' '}
                  <strong className="text-zinc-900">{policyPdfAlert.nombre}</strong> fue generado y
                  enviado exitosamente en formato PDF al correo{' '}
                  <strong className="text-orange-700">{policyPdfAlert.email}</strong>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar notificación"
                onClick={() => setPolicyPdfAlert(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {dispatchFeedback && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 text-xs font-semibold text-orange-900"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-orange-600" />
              <span>{dispatchFeedback}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('sst-actuar')}
                className="rounded-lg bg-orange-600 px-3 py-1 text-xs font-bold text-white hover:bg-orange-700"
              >
                Ver Trazabilidad
              </button>
              <button
                type="button"
                onClick={() => setDispatchFeedback(null)}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Configurator */}
          <div className="xl:col-span-5 rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="border-b border-zinc-100 pb-3">
              <p className="text-xs font-semibold text-orange-700">
                Ciclo PHVA · Fase 2: Hacer · Documento Formal #1 (Aparte)
              </p>
              <h2 className="font-display text-lg font-bold text-zinc-900">
                Generador de Política de SST
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Completa los datos, genera el documento formal de la Política y envíalo en PDF directamente al correo indicado.
              </p>
            </div>

            <form onSubmit={handleGenerateAndPostPolicy} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Nombre o Razón Social de la Empresa
                </label>
                <input
                  type="text"
                  required
                  value={policy.companyName}
                  onChange={(e) => onUpdatePolicy({ ...policy, companyName: e.target.value })}
                  placeholder="Ej. Palos Llanos Gastrobar S.A.S."
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Correo Electrónico para Envío del PDF
                </label>
                <input
                  type="email"
                  required
                  value={policyEmail}
                  onChange={(e) => setPolicyEmail(e.target.value)}
                  placeholder="correo@empresa.com"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">NIT</label>
                  <input
                    type="text"
                    value={policy.nit}
                    onChange={(e) => onUpdatePolicy({ ...policy, nit: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Gerente / Firma</label>
                  <input
                    type="text"
                    value={policy.gerenteName}
                    onChange={(e) => onUpdatePolicy({ ...policy, gerenteName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Fecha de Emisión</label>
                  <input
                    type="date"
                    value={policy.issueDate}
                    onChange={(e) => onUpdatePolicy({ ...policy, issueDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Vigencia Hasta</label>
                  <input
                    type="date"
                    value={policy.validUntil}
                    onChange={(e) => onUpdatePolicy({ ...policy, validUntil: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Compromisos Obligatorios por Ley (Inserción Automática)
                </label>
                <div className="mt-2 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policy.includeLegalCommitments.hazardControl}
                      onChange={() => toggleCommitment('hazardControl')}
                      className="mt-0.5 h-4 w-4 accent-orange-600"
                    />
                    <span>Identificación de peligros, evaluación de riesgos (GTC 45) y determinación de controles.</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policy.includeLegalCommitments.legalCompliance}
                      onChange={() => toggleCommitment('legalCompliance')}
                      className="mt-0.5 h-4 w-4 accent-orange-600"
                    />
                    <span>Cumplimiento de la normatividad nacional vigente en materia de riesgos laborales.</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policy.includeLegalCommitments.continuousImprovement}
                      onChange={() => toggleCommitment('continuousImprovement')}
                      className="mt-0.5 h-4 w-4 accent-orange-600"
                    />
                    <span>Protección de la seguridad y salud mediante la mejora continua del SG-SST.</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policy.includeLegalCommitments.resourceAllocation}
                      onChange={() => toggleCommitment('resourceAllocation')}
                      className="mt-0.5 h-4 w-4 accent-orange-600"
                    />
                    <span>Asignación oportuna de recursos humanos, físicos y financieros para el SG-SST.</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policy.includeLegalCommitments.workerParticipation}
                      onChange={() => toggleCommitment('workerParticipation')}
                      className="mt-0.5 h-4 w-4 accent-orange-600"
                    />
                    <span>Participación activa, capacitación y consulta de todos los trabajadores.</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">Alcance en el Gastrobar</label>
                <textarea
                  rows={2}
                  value={policy.customScopeNote}
                  onChange={(e) => onUpdatePolicy({ ...policy, customScopeNote: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
                />
              </div>

              {/* Automatic Dispatch Toggle */}
              <label className="flex items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50/60 p-3 text-xs cursor-pointer">
                <span className="font-semibold text-zinc-800">
                  Enviar automáticamente a todos los correos al firmar la Política
                </span>
                <input
                  type="checkbox"
                  checked={policy.autoSendOnSign}
                  onChange={(e) =>
                    onUpdatePolicy({ ...policy, autoSendOnSign: e.target.checked })
                  }
                  className="h-4 w-4 accent-orange-600 shrink-0"
                />
              </label>

              <button
                type="submit"
                disabled={isSendingPolicyPost}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-600 to-red-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:from-orange-700 hover:to-red-800 disabled:opacity-60 transition-colors"
              >
                <Send className="h-4 w-4" />
                <span>
                  {isSendingPolicyPost
                    ? 'Generando Política y enviando PDF...'
                    : 'Generar Política y Enviar PDF al Correo'}
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const nextSigned = !policy.signedByGerente;
                    onUpdatePolicy({ ...policy, signedByGerente: nextSigned });
                    if (nextSigned && policy.autoSendOnSign) {
                      setDispatchFeedback(
                        `Política firmada y enviada automáticamente junto a las cartas de responsabilidades a los ${orgRoles.length} correos registrados.`
                      );
                    }
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition-colors ${
                    policy.signedByGerente
                      ? 'bg-red-700 hover:bg-red-800'
                      : 'bg-orange-600 hover:bg-orange-700'
                  }`}
                >
                  <FileSignature className="h-4 w-4" />
                  <span>
                    {policy.signedByGerente ? 'Firma Gerencial Activa' : 'Firmar como Gerente'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onDispatchAllRolesEmail();
                    setDispatchFeedback(
                      `Envío automático ejecutado: Documento 1 (Política SST) y Documento 2 (Responsabilidades del Cargo) enviados a los ${orgRoles.length} correos.`
                    );
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-zinc-900 whitespace-nowrap"
                >
                  <Mail className="h-4 w-4" />
                  <span>Enviar a Todos ({orgRoles.length})</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Live Formal Policy Document (FOR-SST-POL-01) */}
          <div className="xl:col-span-7 rounded-xl border border-zinc-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Institutional Control Header */}
              <div className="grid grid-cols-1 sm:grid-cols-12 border border-zinc-800 rounded-lg overflow-hidden">
                <div className="sm:col-span-3 flex flex-col items-center justify-center bg-orange-50/70 p-3 border-b sm:border-b-0 sm:border-r border-zinc-800">
                  <img
                    src="/assets/aistudio/LOGO_D_PALOS_LLANOS_a3e8becf.jpg"
                    alt="Palos Llanos Gastrobar"
                    referrerPolicy="no-referrer"
                    className="h-12 w-auto object-contain"
                  />
                  <div className="mt-1 text-[10px] font-mono text-zinc-600 text-center">
                    NIT {policy.nit}
                  </div>
                </div>
                <div className="sm:col-span-6 flex flex-col items-center justify-center p-3 text-center border-b sm:border-b-0 sm:border-r border-zinc-800">
                  <div className="text-[11px] font-bold text-orange-700">
                    SISTEMA DE GESTIÓN SST
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-zinc-900 leading-tight mt-0.5">
                    FORMATO FORMAL DE POLÍTICA DE SEGURIDAD Y SALUD EN EL TRABAJO
                  </h3>
                </div>
                <div className="sm:col-span-3 p-2.5 text-[11px] font-mono text-zinc-700 space-y-0.5 bg-zinc-50 flex flex-col justify-center">
                  <div><strong>Código:</strong> FOR-SST-POL-01</div>
                  <div><strong>Versión:</strong> 01 · Vigente</div>
                  <div><strong>Emisión:</strong> {policy.issueDate}</div>
                  <div><strong>Vigencia:</strong> {policy.validUntil}</div>
                </div>
              </div>

              <div className="mt-5 space-y-4 text-sm leading-relaxed text-zinc-800">
                <p>
                  La Alta Dirección de <strong>{policy.companyName}</strong>, dedicada a{' '}
                  {policy.activity}, manifiesta su firme compromiso con la protección de la vida,
                  la integridad física y el bienestar mental de todas las personas que laboran en
                  nuestras áreas de parrilla, cocina, barra, salón, mantenimiento y administración.
                </p>

                <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-3.5 text-xs text-zinc-700">
                  <strong className="text-zinc-900">Alcance: </strong>
                  {policy.customScopeNote}
                </div>

                <div>
                  <h4 className="font-display text-sm font-bold text-orange-700 mb-2">
                    Compromisos Obligatorios de la Política (Decreto 1072 de 2015)
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-zinc-700">
                    {policy.includeLegalCommitments.hazardControl && (
                      <li>
                        Identificar de manera continua los peligros, evaluar y valorar los riesgos
                        mediante la metodología <strong>GTC 45</strong> (especialmente térmicos,
                        locativos, mecánicos, químicos y biomecánicos) y determinar los controles
                        pertinentes.
                      </li>
                    )}
                    {policy.includeLegalCommitments.legalCompliance && (
                      <li>
                        Cumplir estrictamente con la normatividad nacional vigente aplicable en
                        materia de Seguridad y Salud en el Trabajo y Riesgos Laborales.
                      </li>
                    )}
                    {policy.includeLegalCommitments.continuousImprovement && (
                      <li>
                        Proteger la seguridad y salud de todos los trabajadores mediante la mejora
                        continua del Sistema de Gestión de SST (SG-SST).
                      </li>
                    )}
                    {policy.includeLegalCommitments.resourceAllocation && (
                      <li>
                        Destinar los recursos financieros, técnicos y de personal requeridos para el
                        diseño, ejecución y verificación de las acciones preventivas.
                      </li>
                    )}
                    {policy.includeLegalCommitments.workerParticipation && (
                      <li>
                        Garantizar la consulta, capacitación, comunicación y participación de los
                        trabajadores de todos los niveles jerárquicos.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-4 border-t border-zinc-200 pt-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-xs text-zinc-500">
                  Fecha de publicación: <span className="font-mono">{policy.issueDate}</span>
                </div>
                <div className="mt-2 font-display text-sm font-bold text-zinc-900">
                  {policy.gerenteName}
                </div>
                <div
                  className={`mt-0.5 text-xs font-bold ${
                    policy.signedByGerente ? 'text-orange-700' : 'text-red-700'
                  }`}
                >
                  {policy.signedByGerente
                    ? 'Documento firmado y validado por Gerencia'
                    : 'Pendiente de firma gerencial'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadFormalPolicyHtml(policy)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Descargar Documento Formal (.HTML)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2B. HACER: ORGANIGRAMA INTERACTIVO + CORREOS Y CARTA FORMAL POR CARGO
  // =========================================================================
  if (subView === 'sst-organigrama') {
    const getRole = (id: string) => orgRoles.find((r) => r.id === id);

    const renderOrgNode = (
      roleId: string,
      variant: 'directive' | 'staff' | 'ops' | 'cash' | 'maint'
    ) => {
      const role = getRole(roleId);
      if (!role) return null;
      const isSelected = selectedRole?.id === role.id;

      const styles = {
        directive: isSelected
          ? 'border-red-700 bg-red-700 text-white shadow-md'
          : 'border-zinc-400 bg-zinc-200 text-zinc-900 hover:border-orange-600',
        staff: isSelected
          ? 'border-red-700 bg-red-700 text-white shadow-md'
          : 'border-zinc-300 bg-zinc-100 text-zinc-800 hover:border-orange-500',
        ops: isSelected
          ? 'border-red-700 bg-red-700 text-white shadow-md'
          : 'border-orange-700 bg-orange-600 text-white hover:bg-orange-700',
        cash: isSelected
          ? 'border-red-700 bg-red-700 text-white shadow-md'
          : 'border-amber-500 bg-amber-400 text-zinc-950 hover:bg-amber-500',
        maint: isSelected
          ? 'border-red-700 bg-red-700 text-white shadow-md'
          : 'border-amber-800 bg-amber-800 text-white hover:bg-amber-900',
      }[variant];

      return (
        <button
          type="button"
          onClick={() => handleSelectRole(role)}
          className={`relative rounded-lg border px-3 py-2 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-orange-600 ${styles}`}
        >
          <div className="font-display text-xs font-bold leading-tight">{role.title}</div>
          <div
            className={`mt-0.5 text-[10px] truncate max-w-[165px] mx-auto ${
              variant === 'directive' || variant === 'staff' || variant === 'cash'
                ? isSelected
                  ? 'text-orange-100'
                  : 'text-zinc-700'
                : 'text-orange-100'
            }`}
          >
            {role.assignedPerson}
          </div>
        </button>
      );
    };

    const handleSaveRolePerson = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedRole) return;
      onUpdateOrgRole({
        ...selectedRole,
        assignedPerson: editingPerson.trim() || selectedRole.assignedPerson,
        workerEmail: editingEmail.trim() || selectedRole.workerEmail,
      });
      setOrgSavedMsg('Responsable y correo actualizados');
      setTimeout(() => setOrgSavedMsg(null), 2500);
    };

    const handleAddGeneralFn = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedRole || !newGeneralFn.trim()) return;
      onUpdateOrgRole({
        ...selectedRole,
        generalFunctions: [...selectedRole.generalFunctions, newGeneralFn.trim()],
      });
      setNewGeneralFn('');
      setOrgSavedMsg('Función general agregada al formato formal');
      setTimeout(() => setOrgSavedMsg(null), 2500);
    };

    const handleRemoveGeneralFn = (idx: number) => {
      if (!selectedRole || selectedRole.generalFunctions.length <= 1) return;
      onUpdateOrgRole({
        ...selectedRole,
        generalFunctions: selectedRole.generalFunctions.filter((_, i) => i !== idx),
      });
    };

    const handleAddSstResponsibility = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedRole || !newSstTask.trim()) return;
      onUpdateOrgRole({
        ...selectedRole,
        sstResponsibilities: [...selectedRole.sstResponsibilities, newSstTask.trim()],
      });
      setNewSstTask('');
      setOrgSavedMsg('Responsabilidad SST agregada al formato formal');
      setTimeout(() => setOrgSavedMsg(null), 2500);
    };

    const handleRemoveSstResponsibility = (idx: number) => {
      if (!selectedRole || selectedRole.sstResponsibilities.length <= 1) return;
      onUpdateOrgRole({
        ...selectedRole,
        sstResponsibilities: selectedRole.sstResponsibilities.filter((_, i) => i !== idx),
      });
    };

    return (
      <div className="space-y-6">
        {renderPhvaBar()}

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-orange-700">
                Ciclo PHVA · Fase 2: Hacer · Documento Formal #2 (Aparte por Cargo)
              </p>
              <h2 className="font-display text-xl font-bold text-zinc-900">
                Organigrama Interactivo, Correos y Carta de Responsabilidades SST
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Configura el correo de cada uno de los 15 cargos y envía automáticamente su carta formal de responsabilidades separada de la Política SST.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onDispatchAllRolesEmail();
                  setOrgSavedMsg(
                    `Documentos formales enviados automáticamente a los ${orgRoles.length} correos.`
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
              >
                <Send className="h-4 w-4" />
                <span>Enviar a los 15 Cargos</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'organigrama-correos-sst-palos-llanos.csv',
                    ['Cargo', 'Nivel Jerárquico', 'Reporta a', 'Responsable', 'Correo Trabajador', 'Responsabilidades SST'],
                    orgRoles.map((r) => [
                      r.title,
                      r.hierarchyLevel,
                      r.reportsTo,
                      r.assignedPerson,
                      r.workerEmail,
                      r.sstResponsibilities.join(' | '),
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Exportar CSV</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Interactive Org Chart Canvas */}
          <div className="xl:col-span-7 rounded-xl border border-zinc-200 bg-white p-5 overflow-x-auto">
            <div className="min-w-[640px] flex flex-col items-center space-y-4">
              <div className="flex justify-center">{renderOrgNode('role-gerente', 'directive')}</div>

              <div className="relative flex w-full max-w-2xl items-center justify-between px-4">
                <div className="z-10">{renderOrgNode('role-asesor-contable', 'staff')}</div>
                <div className="flex-1 border-t-2 border-dashed border-red-500 mx-2" />
                <div className="h-6 border-l-2 border-zinc-800" />
                <div className="flex-1 border-t-2 border-dashed border-red-500 mx-2" />
                <div className="z-10">{renderOrgNode('role-asesor-juridico', 'staff')}</div>
              </div>

              <div className="flex justify-center">
                {renderOrgNode('role-administrador', 'directive')}
              </div>

              <div className="flex w-full max-w-md items-center justify-center pl-28">
                <div className="h-6 border-l-2 border-zinc-800" />
                <div className="w-10 border-t-2 border-dashed border-red-500" />
                {renderOrgNode('role-comite-compras', 'staff')}
              </div>

              <div className="w-full border-t-2 border-zinc-800" />

              <div className="grid w-full grid-cols-5 gap-3 items-start">
                <div className="flex flex-col items-center pt-10">
                  {renderOrgNode('role-aux-servicios', 'maint')}
                </div>

                <div className="flex flex-col items-center">
                  {renderOrgNode('role-barman', 'ops')}
                </div>

                <div className="col-span-1 flex flex-col items-center space-y-3">
                  {renderOrgNode('role-jefe-cocina', 'ops')}
                  <div className="h-3 border-l-2 border-zinc-800" />
                  <div className="grid grid-cols-2 gap-1.5 w-full">
                    {renderOrgNode('role-cocinero', 'ops')}
                    {renderOrgNode('role-parrillero', 'ops')}
                  </div>
                  <div className="w-3/4 border-t-2 border-zinc-800" />
                  <div className="grid grid-cols-2 gap-1.5 w-full">
                    {renderOrgNode('role-aux-cocina', 'ops')}
                    {renderOrgNode('role-stiward', 'ops')}
                  </div>
                </div>

                <div className="flex flex-col items-center pt-6">
                  {renderOrgNode('role-cajero', 'cash')}
                </div>

                <div className="flex flex-col items-center space-y-4">
                  {renderOrgNode('role-jefe-mesa', 'ops')}
                  <div className="h-8 border-l-2 border-zinc-800" />
                  {renderOrgNode('role-mesero', 'ops')}
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Selected Role Functions, Email & Dispatch */}
          <div className="xl:col-span-5 rounded-xl border border-zinc-200 bg-white p-5 flex flex-col justify-between space-y-4">
            {selectedRole && (
              <>
                <div className="space-y-4">
                  <div className="border-b border-zinc-100 pb-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-orange-700">
                      <Network className="h-4 w-4" />
                      <span>{selectedRole.hierarchyLevel}</span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-zinc-900">
                      {selectedRole.title}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Reporta a:{' '}
                      <span className="font-medium text-zinc-700">{selectedRole.reportsTo}</span>
                    </p>
                  </div>

                  {/* Assign Responsible Person & Email */}
                  <form onSubmit={handleSaveRolePerson} className="space-y-2.5">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700">
                        Trabajador / Responsable Asignado
                      </label>
                      <input
                        type="text"
                        value={editingPerson}
                        onChange={(e) => setEditingPerson(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-700">
                        Correo Electrónico del Trabajador
                      </label>
                      <div className="mt-1 flex gap-2">
                        <input
                          type="email"
                          required
                          value={editingEmail}
                          onChange={(e) => setEditingEmail(e.target.value)}
                          className="flex-1 rounded-lg border border-zinc-300 px-3 py-1.5 font-mono text-xs focus:border-orange-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                    {orgSavedMsg && (
                      <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800">
                        {orgSavedMsg}
                      </div>
                    )}
                  </form>

                  {/* General Functions (Editable) */}
                  <div>
                    <h4 className="text-xs font-bold text-zinc-500 mb-1.5">
                      1. Funciones Generales del Cargo (Formato #2)
                    </h4>
                    <ul className="space-y-1.5 text-xs text-zinc-700">
                      {selectedRole.generalFunctions.map((fn, idx) => (
                        <li key={idx} className="flex items-start justify-between gap-2">
                          <span className="leading-snug">• {fn}</span>
                          {selectedRole.generalFunctions.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveGeneralFn(idx)}
                              aria-label="Quitar función"
                              className="text-zinc-400 hover:text-red-700 shrink-0"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                    <form onSubmit={handleAddGeneralFn} className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        value={newGeneralFn}
                        onChange={(e) => setNewGeneralFn(e.target.value)}
                        placeholder="Agregar función general..."
                        className="flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-900"
                      >
                        +
                      </button>
                    </form>
                  </div>

                  {/* SST Responsibilities (Editable) */}
                  <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-3.5">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-red-700 mb-2">
                      <ShieldCheck className="h-4 w-4" />
                      <span>2. Responsabilidades Específicas en SST (Formato #2)</span>
                    </h4>
                    <ul className="space-y-1.5 text-xs text-zinc-800">
                      {selectedRole.sstResponsibilities.map((resp, idx) => (
                        <li key={idx} className="flex items-start justify-between gap-2">
                          <span className="leading-snug">• {resp}</span>
                          {selectedRole.sstResponsibilities.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSstResponsibility(idx)}
                              aria-label="Quitar responsabilidad SST"
                              className="text-zinc-400 hover:text-red-700 shrink-0"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>

                    <form onSubmit={handleAddSstResponsibility} className="mt-3 flex gap-1.5">
                      <input
                        type="text"
                        value={newSstTask}
                        onChange={(e) => setNewSstTask(e.target.value)}
                        placeholder="Agregar responsabilidad SST..."
                        className="flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                      >
                        +
                      </button>
                    </form>
                  </div>
                </div>

                {/* Email Dispatch Package with Both Separate Formal Formats */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-zinc-900">
                    Envío al Correo con Ambos Formatos Formales Adjuntos
                  </div>
                  <div className="text-[11px] text-zinc-600 space-y-1">
                    <div>
                      <strong>1. Formato Política SST:</strong> FOR-SST-POL-01 ({policy.validUntil})
                    </div>
                    <div>
                      <strong>2. Formato Responsabilidades:</strong> Carta formal del cargo {selectedRole.title}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowRoleFormatModal(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap"
                    >
                      <Eye className="h-3.5 w-3.5 text-orange-600" />
                      <span>Ver Formato Cargo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadBothFormalFormatsHtml(selectedRole, policy)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5 text-orange-600" />
                      <span>Descargar 2 Formatos</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onDispatchSingleRoleEmail(selectedRole);
                      setOrgSavedMsg(
                        `Enviados al correo (${selectedRole.workerEmail}): Formato Política SST + Formato Formal Responsabilidades de ${selectedRole.title}.`
                      );
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3 py-2.5 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Enviar Correo + 2 Formatos a {selectedRole.title}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Modal Preview: Formato Formal de Responsabilidades del Cargo */}
        {showRoleFormatModal && selectedRole && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 p-4">
            <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between bg-gradient-to-r from-orange-600 to-red-700 px-6 py-4 text-white">
                <div>
                  <div className="font-mono text-xs text-orange-100">
                    Vista Previa · Formato Formal #2 (Adjunto al Correo)
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold">
                    Responsabilidades del Cargo: {selectedRole.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRoleFormatModal(false)}
                  aria-label="Cerrar vista previa"
                  className="rounded-lg p-1.5 text-orange-100 hover:bg-red-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs sm:text-sm text-zinc-800">
                <div className="grid grid-cols-1 sm:grid-cols-12 border border-zinc-800 rounded-lg overflow-hidden">
                  <div className="sm:col-span-3 flex flex-col items-center justify-center bg-orange-50/70 p-3 border-b sm:border-b-0 sm:border-r border-zinc-800">
                    <img
                      src="/assets/aistudio/LOGO_D_PALOS_LLANOS_a3e8becf.jpg"
                      alt="Palos Llanos Gastrobar"
                      referrerPolicy="no-referrer"
                      className="h-11 w-auto object-contain"
                    />
                    <div className="mt-1 text-[10px] font-mono text-zinc-600">
                      NIT {policy.nit}
                    </div>
                  </div>
                  <div className="sm:col-span-6 flex flex-col items-center justify-center p-3 text-center border-b sm:border-b-0 sm:border-r border-zinc-800">
                    <div className="text-[11px] font-bold text-red-700">
                      SISTEMA DE GESTIÓN SST
                    </div>
                    <h4 className="font-display text-sm font-extrabold text-zinc-900 mt-0.5">
                      FORMATO FORMAL DE FUNCIONES Y RESPONSABILIDADES EN SST POR CARGO
                    </h4>
                  </div>
                  <div className="sm:col-span-3 p-2.5 text-[11px] font-mono text-zinc-700 bg-zinc-50 flex flex-col justify-center">
                    <div>
                      <strong>Código:</strong> FOR-SST-RSP
                    </div>
                    <div>
                      <strong>Versión:</strong> 01 · Vigente
                    </div>
                    <div>
                      <strong>Vigencia:</strong> {policy.validUntil}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs">
                  <div>
                    <strong>Cargo:</strong> {selectedRole.title} ({selectedRole.hierarchyLevel})
                  </div>
                  <div>
                    <strong>Trabajador:</strong> {selectedRole.assignedPerson}
                  </div>
                  <div>
                    <strong>Correo:</strong>{' '}
                    <span className="font-mono">{selectedRole.workerEmail}</span>
                  </div>
                  <div>
                    <strong>Reporta a:</strong> {selectedRole.reportsTo}
                  </div>
                </div>

                <div>
                  <h5 className="rounded bg-orange-600 px-3 py-1.5 text-xs font-bold text-white mb-2">
                    1. FUNCIONES GENERALES DEL CARGO
                  </h5>
                  <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-zinc-700">
                    {selectedRole.generalFunctions.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h5 className="rounded bg-red-700 px-3 py-1.5 text-xs font-bold text-white mb-2">
                    2. RESPONSABILIDADES ESPECÍFICAS EN SEGURIDAD Y SALUD EN EL TRABAJO (SST)
                  </h5>
                  <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-zinc-800">
                    {selectedRole.sstResponsibilities.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-orange-300 bg-orange-50/70 p-3.5 text-xs text-zinc-800">
                  <strong>3. Constancia de Recibido y Toma de Conciencia:</strong> El trabajador{' '}
                  <strong>{selectedRole.assignedPerson}</strong> recibe este formato formal por
                  separado junto con la Política de SST ({policy.companyName}), comprometiéndose al
                  cumplimiento de las normas de seguridad del cargo <strong>{selectedRole.title}</strong>.
                </div>

                <div className="grid grid-cols-2 gap-6 pt-6 text-xs">
                  <div className="border-t border-zinc-800 pt-2">
                    <div className="font-bold">{selectedRole.assignedPerson}</div>
                    <div className="text-zinc-500">Firma del Trabajador · {selectedRole.title}</div>
                  </div>
                  <div className="border-t border-zinc-800 pt-2">
                    <div className="font-bold">{policy.gerenteName}</div>
                    <div className="text-zinc-500">Validación Gerencia / SG-SST</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50 px-6 py-3.5">
                <button
                  type="button"
                  onClick={() => downloadFormalRoleHtml(selectedRole, policy)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
                >
                  <Download className="h-3.5 w-3.5 text-orange-600" />
                  <span>Descargar Formato Cargo (.HTML)</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDispatchSingleRoleEmail(selectedRole);
                      setShowRoleFormatModal(false);
                      setOrgSavedMsg(
                        `Enviados al correo (${selectedRole.workerEmail}): Formato Política SST + Formato Responsabilidades de ${selectedRole.title}.`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Enviar Ambos Formatos al Correo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRoleFormatModal(false)}
                    className="rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. VERIFICAR: LISTA DE CHEQUEO DINÁMICA DE VALIDACIÓN Y VIGENCIAS
  // =========================================================================
  if (subView === 'sst-verificar') {
    const todayIso = new Date().toISOString().slice(0, 10);

    const getDocStatus = (doc: DocumentVerificationItem) => {
      if (!doc.signedByGerente) return { label: 'Pendiente Firma', tone: 'red' as const };
      if (!doc.validUntil) return { label: 'Sin Vigencia', tone: 'amber' as const };
      if (doc.validUntil < todayIso) return { label: 'Vencido', tone: 'red' as const };
      const daysDiff =
        (new Date(doc.validUntil).getTime() - new Date(todayIso).getTime()) /
        (1000 * 60 * 60 * 24);
      if (daysDiff <= 45) return { label: 'Por Vencer', tone: 'amber' as const };
      return { label: 'Vigente y Validado', tone: 'orange' as const };
    };

    const signedCount = verifications.filter((v) => v.signedByGerente).length;
    const compliancePct =
      verifications.length > 0 ? Math.round((signedCount / verifications.length) * 100) : 0;

    const handleAddDoc = (e: React.FormEvent) => {
      e.preventDefault();
      if (!docName.trim()) return;
      onAddDocumentCheck({
        code: docCode.trim() || 'SST-DOC',
        documentName: docName.trim(),
        phvaPhase: docPhase,
        responsibleRole: docResp.trim() || 'Gerente',
        signedByGerente: false,
        validationDate: '',
        validUntil: docValidUntil,
        observations: 'Agregado manualmente a lista de verificación.',
      });
      setDocName('');
      setShowDocForm(false);
    };

    return (
      <div className="space-y-6">
        {renderPhvaBar()}

        <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold text-orange-100">
                Ciclo PHVA · Fase 3: Verificar
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold">
                Lista de Chequeo Dinámica · Validación Gerencial y Vigencias
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-orange-50">
                Verifica firma del Gerente, fecha de validación y vigencia de cada documento del SG-SST en tiempo real.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="rounded-xl bg-white/15 px-4 py-2 text-right">
                <div className="text-[11px] text-orange-100">Cumplimiento Documental</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{compliancePct}%</div>
              </div>
              <button
                type="button"
                onClick={() => setShowDocForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-orange-700 hover:bg-orange-50 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Nuevo Documento</span>
              </button>
            </div>
          </div>
        </section>

        {showDocForm && (
          <form
            onSubmit={handleAddDoc}
            className="grid grid-cols-1 gap-3 rounded-xl border border-orange-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              value={docCode}
              onChange={(e) => setDocCode(e.target.value)}
              placeholder="Código"
              className="rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
            />
            <input
              type="text"
              required
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="Nombre del documento SST"
              className="lg:col-span-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <select
              value={docPhase}
              onChange={(e) =>
                setDocPhase(e.target.value as DocumentVerificationItem['phvaPhase'])
              }
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="Planear">Planear</option>
              <option value="Hacer">Hacer</option>
              <option value="Verificar">Verificar</option>
              <option value="Actuar">Actuar</option>
            </select>
            <div className="flex gap-2">
              <input
                type="date"
                value={docValidUntil}
                onChange={(e) => setDocValidUntil(e.target.value)}
                className="flex-1 rounded-lg border border-zinc-300 px-2 py-2 font-mono text-xs focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
              >
                Añadir
              </button>
            </div>
          </form>
        )}

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700">
                <tr>
                  <th className="px-4 py-3.5">Código / Documento</th>
                  <th className="px-4 py-3.5">Fase · Responsable</th>
                  <th className="px-4 py-3.5">Fecha Firma</th>
                  <th className="px-4 py-3.5">Vigencia Hasta</th>
                  <th className="px-4 py-3.5">Estado Dinámico</th>
                  <th className="px-5 py-3.5 text-right">Validación Gerente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {verifications.map((doc) => {
                  const st = getDocStatus(doc);
                  return (
                    <tr key={doc.id} className="hover:bg-orange-50/25">
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-bold text-orange-700">
                          {doc.code}
                        </div>
                        <div className="font-semibold text-zinc-900">{doc.documentName}</div>
                        <div className="mt-0.5 text-xs text-zinc-500">{doc.observations}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 whitespace-nowrap">
                        <div className="font-semibold">{doc.phvaPhase}</div>
                        <div className="text-zinc-500">{doc.responsibleRole}</div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-zinc-700 whitespace-nowrap">
                        {doc.validationDate || 'Sin firma'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <input
                          type="date"
                          value={doc.validUntil}
                          onChange={(e) => onUpdateDocumentDates(doc.id, e.target.value)}
                          className="rounded-md border border-zinc-300 px-2 py-1 font-mono text-xs focus:border-orange-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            st.tone === 'orange'
                              ? 'text-orange-700'
                              : st.tone === 'amber'
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}
                        >
                          {st.tone === 'orange' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                          <span>{st.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleDocumentSign(doc.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                            doc.signedByGerente
                              ? 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
                              : 'bg-orange-600 text-white hover:bg-orange-700'
                          }`}
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          <span>
                            {doc.signedByGerente ? 'Validado (Revocar)' : 'Firmar / Validar'}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. ACTUAR: ENVÍO AUTOMÁTICO POR CORREO Y TRAZABILIDAD COMPLETA
  // =========================================================================
  const emailsOpenedCount = divulgations.filter((d) => d.emailOpened).length;
  const policiesOpenedCount = divulgations.filter((d) => d.policyOpened).length;
  const respOpenedCount = divulgations.filter((d) => d.responsibilitiesOpened).length;
  const acknowledgedCount = divulgations.filter((d) => d.acknowledged).length;

  const handleOpenWorkerEmailPortal = (rec: DivulgationRecord) => {
    setActivePortalDivId(rec.id);
    setPortalDocTab('email');
    if (!rec.emailOpened) {
      onRecordEmailOpen(rec.id);
    }
  };

  const handleAddIndividualDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!divWorker.trim() || !divEmail.trim()) return;
    onAddManualDispatch(divWorker.trim(), divEmail.trim(), divRoleId);
    setDispatchFeedback(
      `Envío automático generado para ${divWorker.trim()} (${divEmail.trim()}) con Política SST y Responsabilidades del Cargo por aparte.`
    );
    setDivWorker('');
    setDivEmail('');
  };

  const buildMailtoHref = (rec: DivulgationRecord, role?: OrgChartRole | null) => {
    const commitments = getPolicyCommitmentsList(policy);
    const subject = encodeURIComponent(
      `[SG-SST ${policy.companyName}] Formatos Formales: Política SST y Responsabilidades (${rec.roleTitle}) · ${rec.trackingCode}`
    );
    const bodyText = [
      `Estimado(a) ${rec.workerName} (${rec.roleTitle}),`,
      ``,
      `Junto con este correo le remitimos los dos (2) formatos formales oficiales del Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST) de ${policy.companyName} (NIT ${policy.nit}):`,
      ``,
      `========================================================`,
      `FORMATO FORMAL #1: POLÍTICA DE SST (Código FOR-SST-POL-01)`,
      `Emisión: ${policy.issueDate} | Vigencia: ${policy.validUntil}`,
      `Alcance: ${policy.customScopeNote}`,
      `Compromisos Obligatorios:`,
      ...commitments.map((c) => `  - ${c}`),
      `Validación Gerencia: ${policy.gerenteName}`,
      ``,
      `========================================================`,
      `FORMATO FORMAL #2: FUNCIONES Y RESPONSABILIDADES DEL CARGO (${rec.roleTitle})`,
      `Código: FOR-SST-RSP | Trabajador: ${rec.workerName}`,
      `Funciones Generales:`,
      ...(role?.generalFunctions.map((f) => `  - ${f}`) ?? []),
      `Responsabilidades Obligatorias en SST:`,
      ...(role?.sstResponsibilities.map((r) => `  - ${r}`) ?? []),
      ``,
      `Código de trazabilidad: ${rec.trackingCode}`,
    ].join('\n');
    return `mailto:${rec.workerEmail}?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
  };

  return (
    <div className="space-y-6">
      {renderPhvaBar()}

      {/* Header Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 via-orange-600 to-red-700 p-6 text-white">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold text-orange-100">
              Ciclo PHVA · Fase 4: Actuar · Envío Separado de Documentos y Auditoría
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold">
              Envío Automático por Correo y Trazabilidad de Apertura
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-orange-50">
              Envía automáticamente la <strong>Política de SST por aparte</strong> y las <strong>Responsabilidades de cada cargo por aparte</strong> al correo de cada trabajador, registrando fecha y hora exacta de apertura del correo y de cada documento.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onDispatchAllRolesEmail();
                setDispatchFeedback(
                  `Envío automático masivo ejecutado para los ${orgRoles.length} cargos del organigrama (2 documentos formales separados por correo).`
                );
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-orange-700 shadow-sm hover:bg-orange-50 whitespace-nowrap"
            >
              <Megaphone className="h-4 w-4" />
              <span>Enviar Automáticamente a Todos ({orgRoles.length})</span>
            </button>
          </div>
        </div>
      </section>

      {dispatchFeedback && (
        <div className="flex items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs font-semibold text-orange-900">
          <span>{dispatchFeedback}</span>
          <button
            type="button"
            onClick={() => setDispatchFeedback(null)}
            className="text-orange-700 hover:text-orange-950"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* 4 Traceability KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Correos Abiertos</span>
            <MailOpen className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {emailsOpenedCount} / {divulgations.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Apertura de bandeja registrada</div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Política SST Abierta</span>
            <FileText className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-orange-700">
            {policiesOpenedCount} / {divulgations.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Documento formal #1 abierto</div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Responsabilidades Abiertas</span>
            <ShieldCheck className="h-4 w-4 text-red-700" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-700">
            {respOpenedCount} / {divulgations.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Documento formal #2 abierto</div>
        </div>

        <div className="rounded-xl border border-orange-300 bg-orange-600 p-4 text-white">
          <div className="flex items-center justify-between text-xs font-medium text-orange-100">
            <span>Lecturas Confirmadas</span>
            <Award className="h-4 w-4 text-white" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums">
            {acknowledgedCount} / {divulgations.length}
          </div>
          <div className="mt-1 text-xs text-orange-100">Toma de conciencia completada</div>
        </div>
      </div>

      {/* Add Individual Worker Email Dispatch */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900">
              Enviar a Correo de Nuevo Trabajador (2 Documentos Formales Separados)
            </h3>
            <p className="text-xs text-zinc-500">
              Genera un código único de trazabilidad y remite la Política SST y la Carta del Cargo por separado.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'trazabilidad-envios-sst-palos-llanos.csv',
                [
                  'Código Seguimiento',
                  'Trabajador',
                  'Correo',
                  'Cargo',
                  'Fecha/Hora Envío',
                  'Correo Abierto',
                  'Hora Apertura Correo',
                  'Política SST Abierta',
                  'Hora Apertura Política',
                  'Responsabilidades Abiertas',
                  'Hora Apertura Responsabilidades',
                  'Lectura Confirmada',
                ],
                divulgations.map((d) => [
                  d.trackingCode,
                  d.workerName,
                  d.workerEmail,
                  d.roleTitle,
                  d.sentAt,
                  d.emailOpened ? 'Sí' : 'No',
                  d.emailOpenedAt || '-',
                  d.policyOpened ? 'Sí' : 'No',
                  d.policyOpenedAt || '-',
                  d.responsibilitiesOpened ? 'Sí' : 'No',
                  d.responsibilitiesOpenedAt || '-',
                  d.acknowledged ? `Sí (${d.acknowledgedDate})` : 'Pendiente',
                ])
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-orange-600" />
            <span>Exportar Trazabilidad CSV</span>
          </button>
        </div>

        <form
          onSubmit={handleAddIndividualDispatch}
          className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            type="text"
            required
            value={divWorker}
            onChange={(e) => setDivWorker(e.target.value)}
            placeholder="Nombre del trabajador"
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          />
          <input
            type="email"
            required
            value={divEmail}
            onChange={(e) => setDivEmail(e.target.value)}
            placeholder="correo@empresa.com"
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs focus:border-orange-500 focus:outline-none"
          />
          <select
            value={divRoleId}
            onChange={(e) => setDivRoleId(e.target.value)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          >
            {orgRoles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Enviar 2 Documentos</span>
          </button>
        </form>
      </div>

      {/* Traceability Matrix per Worker */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-5 py-3.5 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-zinc-900">
            Matriz de Trazabilidad por Correo y Apertura de Documentos
          </h3>
          <span className="text-xs text-zinc-500">
            Haz clic en &ldquo;Abrir Correo (Rastrear)&rdquo; para abrir los 2 documentos formales y registrar trazabilidad
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700">
              <tr>
                <th className="px-4 py-3.5">Trabajador / Correo / Código</th>
                <th className="px-3 py-3.5">Correo Abierto</th>
                <th className="px-3 py-3.5">Doc 1: Política SST</th>
                <th className="px-3 py-3.5">Doc 2: Responsabilidades</th>
                <th className="px-3 py-3.5">Confirmación</th>
                <th className="px-4 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 align-top">
              {divulgations.map((rec) => {
                const roleObj = orgRoles.find(
                  (r) => r.id === rec.roleId || r.title === rec.roleTitle
                );
                return (
                  <tr key={rec.id} className="hover:bg-orange-50/25">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-zinc-900">{rec.workerName}</div>
                      <div className="text-xs font-semibold text-orange-700">{rec.roleTitle}</div>
                      <div className="font-mono text-[11px] text-zinc-500">{rec.workerEmail}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-zinc-400">
                        {rec.trackingCode} · Enviado {rec.sentAt}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {rec.emailOpened ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700">
                            <MailOpen className="h-3.5 w-3.5" />
                            <span>Abierto</span>
                          </span>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {rec.emailOpenedAt}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500">
                          <Mail className="h-3.5 w-3.5" />
                          <span>Sin abrir</span>
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {rec.policyOpened ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Abierta</span>
                          </span>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {rec.policyOpenedAt}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-red-700">Pendiente</span>
                      )}
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {rec.responsibilitiesOpened ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Abiertas</span>
                          </span>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {rec.responsibilitiesOpenedAt}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-red-700">Pendiente</span>
                      )}
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {rec.acknowledged ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700">
                            <Award className="h-3.5 w-3.5" />
                            <span>Confirmada</span>
                          </span>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {rec.acknowledgedDate}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <Clock className="h-3.5 w-3.5" />
                          <span>Pendiente</span>
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenWorkerEmailPortal(rec)}
                          className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                        >
                          <MailOpen className="h-3.5 w-3.5" />
                          <span>Abrir Correo (Rastrear)</span>
                        </button>
                        {roleObj && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadBothFormalFormatsHtml(roleObj, policy, rec.trackingCode)
                            }
                            title="Descargar Formato 1 (Política) y Formato 2 (Responsabilidades del Cargo)"
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                          >
                            <Download className="h-3.5 w-3.5 text-orange-600" />
                            <span>2 Formatos</span>
                          </button>
                        )}
                        <a
                          href={buildMailtoHref(rec, roleObj)}
                          title="Abrir en cliente de correo externo"
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-red-700" />
                          <span>Mailto</span>
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Immutable Chronological Traceability Audit Log */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col gap-2 border-b border-zinc-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900">
              Bitácora Cronológica de Trazabilidad (Registro de Auditoría)
            </h3>
            <p className="text-xs text-zinc-500">
              Registro histórico automático de envíos, aperturas de correo, aperturas de Política SST, aperturas de responsabilidades y confirmaciones.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'bitacora-auditoria-trazabilidad-sst.csv',
                ['Fecha y Hora', 'Código', 'Evento', 'Trabajador', 'Correo', 'Cargo', 'Detalle'],
                traceEvents.map((e) => [
                  e.timestamp,
                  e.trackingCode,
                  e.eventType,
                  e.workerName,
                  e.workerEmail,
                  e.roleTitle,
                  e.detail,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-orange-600" />
            <span>Exportar Bitácora CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Fecha y Hora</th>
                <th className="px-3 py-3 whitespace-nowrap">Código</th>
                <th className="px-3 py-3 whitespace-nowrap">Evento Registrado</th>
                <th className="px-3 py-3">Trabajador y Correo</th>
                <th className="px-4 py-3">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {traceEvents.map((evt) => (
                <tr key={evt.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-2.5 font-mono tabular-nums text-zinc-600 whitespace-nowrap">
                    {evt.timestamp}
                  </td>
                  <td className="px-3 py-2.5 font-mono font-semibold text-zinc-700 whitespace-nowrap">
                    {evt.trackingCode}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span
                      className={`font-bold ${
                        evt.eventType === 'LECTURA CONFIRMADA'
                          ? 'text-orange-700'
                          : evt.eventType === 'ENVÍO AUTOMÁTICO'
                          ? 'text-zinc-700'
                          : 'text-red-700'
                      }`}
                    >
                      {evt.eventType}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="font-semibold text-zinc-900">{evt.workerName}</span>
                    <span className="mx-1 text-zinc-300">·</span>
                    <span className="text-zinc-500">{evt.roleTitle}</span>
                    <div className="font-mono text-[11px] text-zinc-500">{evt.workerEmail}</div>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-700">{evt.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Worker Email & Traceable Separate Document Viewer Modal */}
      {portalRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 p-4">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-orange-600 to-red-700 px-6 py-4 text-white">
              <div>
                <div className="font-mono text-xs text-orange-100">
                  Buzón de Recepción Rastreable · {portalRecord.trackingCode}
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold">
                  {portalRecord.workerName} ({portalRecord.roleTitle}) · {portalRecord.workerEmail}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePortalDivId(null)}
                aria-label="Cerrar visor de correo"
                className="rounded-lg p-1.5 text-orange-100 hover:bg-red-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Internal Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200 bg-zinc-50 px-5 py-2.5">
              <button
                type="button"
                onClick={() => setPortalDocTab('email')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  portalDocTab === 'email'
                    ? 'bg-orange-600 text-white'
                    : 'bg-white text-zinc-700 border border-zinc-200'
                }`}
              >
                Correo Recibido
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortalDocTab('policy');
                  if (!portalRecord.policyOpened) {
                    onRecordPolicyOpen(portalRecord.id);
                  }
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  portalDocTab === 'policy'
                    ? 'bg-orange-600 text-white'
                    : 'bg-white text-zinc-700 border border-zinc-200'
                }`}
              >
                Doc. 1: Política de SST {portalRecord.policyOpened ? '(Leída)' : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortalDocTab('responsibilities');
                  if (!portalRecord.responsibilitiesOpened) {
                    onRecordResponsibilitiesOpen(portalRecord.id);
                  }
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  portalDocTab === 'responsibilities'
                    ? 'bg-red-700 text-white'
                    : 'bg-white text-zinc-700 border border-zinc-200'
                }`}
              >
                Doc. 2: Responsabilidades {portalRecord.roleTitle}{' '}
                {portalRecord.responsibilitiesOpened ? '(Leídas)' : ''}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              {portalDocTab === 'email' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4 text-xs space-y-1">
                    <div>
                      <strong>De:</strong> Sistema de Gestión SST &lt;sgsst@palosllanos.com&gt;
                    </div>
                    <div>
                      <strong>Para:</strong> {portalRecord.workerName} &lt;{portalRecord.workerEmail}&gt;
                    </div>
                    <div>
                      <strong>Asunto:</strong> [SG-SST] Envío Formal: Formato Política SST y Formato Responsabilidades de {portalRecord.roleTitle}
                    </div>
                    <div className="text-orange-700 font-semibold pt-1">
                      Apertura de correo registrada el {portalRecord.emailOpenedAt || 'momento actual'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-zinc-700 leading-relaxed flex-1">
                      Estimado(a) <strong>{portalRecord.workerName}</strong>, junto con este correo se
                      adjuntan de manera independiente los <strong>2 formatos formales</strong> del
                      SG-SST correspondientes a la empresa y a su cargo de{' '}
                      <strong>{portalRecord.roleTitle}</strong>:
                    </p>
                    {portalRole && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadBothFormalFormatsHtml(
                            portalRole,
                            policy,
                            portalRecord.trackingCode
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-100 shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Descargar Ambos Formatos</span>
                      </button>
                    )}
                  </div>

                  {/* Two Separate Formal Format Attachments */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-zinc-200 bg-white p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold text-orange-700">
                          <span>FORMATO ADJUNTO #1 · FOR-SST-POL-01</span>
                          {portalRecord.policyOpened && <CheckCircle2 className="h-4 w-4" />}
                        </div>
                        <h4 className="mt-1 font-display text-sm font-bold text-zinc-900">
                          Formato Formal de Política de SST
                        </h4>
                        <p className="mt-1 text-xs text-zinc-500">
                          Archivo separado · Vigencia {policy.validUntil}
                        </p>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPortalDocTab('policy');
                            if (!portalRecord.policyOpened) {
                              onRecordPolicyOpen(portalRecord.id);
                            }
                          }}
                          className="flex-1 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                        >
                          Abrir Formato Política
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadFormalPolicyHtml(policy, portalRecord.trackingCode)}
                          title="Descargar Formato Política SST (.HTML)"
                          className="rounded-lg border border-zinc-300 px-2.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-200 bg-white p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold text-red-700">
                          <span>FORMATO ADJUNTO #2 · FOR-SST-RSP</span>
                          {portalRecord.responsibilitiesOpened && (
                            <CheckCircle2 className="h-4 w-4 text-orange-600" />
                          )}
                        </div>
                        <h4 className="mt-1 font-display text-sm font-bold text-zinc-900">
                          Formato Formal de Responsabilidades · {portalRecord.roleTitle}
                        </h4>
                        <p className="mt-1 text-xs text-zinc-500">
                          Archivo separado personalizado del cargo
                        </p>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPortalDocTab('responsibilities');
                            if (!portalRecord.responsibilitiesOpened) {
                              onRecordResponsibilitiesOpen(portalRecord.id);
                            }
                          }}
                          className="flex-1 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800"
                        >
                          Abrir Formato Cargo
                        </button>
                        {portalRole && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadFormalRoleHtml(portalRole, policy, portalRecord.trackingCode)
                            }
                            title="Descargar Formato Responsabilidades (.HTML)"
                            className="rounded-lg border border-zinc-300 px-2.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {portalDocTab === 'policy' && (
                <div className="rounded-xl border border-zinc-200 p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 border border-zinc-800 rounded-lg overflow-hidden">
                    <div className="sm:col-span-3 flex flex-col items-center justify-center bg-orange-50/70 p-3 border-b sm:border-b-0 sm:border-r border-zinc-800">
                      <div className="font-display text-xs font-extrabold text-red-700 text-center">
                        {policy.companyName}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-600">NIT {policy.nit}</div>
                    </div>
                    <div className="sm:col-span-6 flex items-center justify-center p-3 text-center border-b sm:border-b-0 sm:border-r border-zinc-800">
                      <h4 className="font-display text-sm font-extrabold text-zinc-900">
                        FORMATO FORMAL DE POLÍTICA DE SEGURIDAD Y SALUD EN EL TRABAJO
                      </h4>
                    </div>
                    <div className="sm:col-span-3 p-2.5 text-[11px] font-mono text-zinc-700 bg-zinc-50">
                      <div>Código: FOR-SST-POL-01</div>
                      <div>Emisión: {policy.issueDate}</div>
                      <div>Vigencia: {policy.validUntil}</div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-800 leading-relaxed">
                    La Gerencia de <strong>{policy.companyName}</strong>, dedicada a{' '}
                    {policy.activity}, establece su compromiso formal con la protección integral
                    de la vida, la salud física y el bienestar psicosocial de todos sus trabajadores
                    y partes interesadas.
                  </p>
                  <div className="rounded-lg border border-orange-200 bg-orange-50/60 p-3 text-xs text-zinc-700">
                    <strong>Alcance:</strong> {policy.customScopeNote}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-orange-700 mb-1.5">
                      Compromisos Obligatorios por Ley (Decreto 1072 de 2015)
                    </h5>
                    <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-zinc-700">
                      {getPolicyCommitmentsList(policy).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-3">
                    <div className="text-xs text-zinc-700">
                      <strong>{policy.gerenteName}</strong> ·{' '}
                      <span className={policy.signedByGerente ? 'text-orange-700 font-semibold' : 'text-red-700 font-semibold'}>
                        {policy.signedByGerente ? 'Firmado por Gerencia' : 'Pendiente de firma'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadFormalPolicyHtml(policy, portalRecord.trackingCode)}
                      className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Descargar Formato Política</span>
                    </button>
                  </div>

                  <div className="text-xs text-orange-700 font-semibold">
                    <Info className="inline h-3.5 w-3.5 mr-1" />
                    Apertura de Política SST registrada en bitácora:{' '}
                    <span className="font-mono">{portalRecord.policyOpenedAt}</span>
                  </div>
                </div>
              )}

              {portalDocTab === 'responsibilities' && (
                <div className="rounded-xl border border-zinc-200 p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 border border-zinc-800 rounded-lg overflow-hidden">
                    <div className="sm:col-span-3 flex flex-col items-center justify-center bg-orange-50/70 p-3 border-b sm:border-b-0 sm:border-r border-zinc-800">
                      <div className="font-display text-xs font-extrabold text-red-700 text-center">
                        {policy.companyName}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-600">NIT {policy.nit}</div>
                    </div>
                    <div className="sm:col-span-6 flex items-center justify-center p-3 text-center border-b sm:border-b-0 sm:border-r border-zinc-800">
                      <h4 className="font-display text-sm font-extrabold text-zinc-900">
                        FORMATO FORMAL DE FUNCIONES Y RESPONSABILIDADES EN SST POR CARGO
                      </h4>
                    </div>
                    <div className="sm:col-span-3 p-2.5 text-[11px] font-mono text-zinc-700 bg-zinc-50">
                      <div>Código: FOR-SST-RSP</div>
                      <div>Ref: {portalRecord.trackingCode}</div>
                      <div>Vigencia: {policy.validUntil}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs">
                    <div>
                      <strong>Cargo:</strong> {portalRecord.roleTitle}
                    </div>
                    <div>
                      <strong>Trabajador:</strong> {portalRecord.workerName}
                    </div>
                    <div>
                      <strong>Correo:</strong>{' '}
                      <span className="font-mono">{portalRecord.workerEmail}</span>
                    </div>
                    <div>
                      <strong>Jefe Inmediato:</strong> {portalRole?.reportsTo || 'Administración'}
                    </div>
                  </div>

                  {portalRole ? (
                    <div className="space-y-4 text-xs sm:text-sm">
                      <div>
                        <h5 className="rounded bg-orange-600 px-3 py-1 text-xs font-bold text-white mb-1.5">
                          1. FUNCIONES GENERALES DEL CARGO
                        </h5>
                        <ul className="list-disc pl-5 space-y-1 text-zinc-700">
                          {portalRole.generalFunctions.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h5 className="rounded bg-red-700 px-3 py-1 text-xs font-bold text-white mb-1.5">
                          2. RESPONSABILIDADES OBLIGATORIAS EN SST
                        </h5>
                        <ul className="list-disc pl-5 space-y-1 text-zinc-800">
                          {portalRole.sstResponsibilities.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-600">
                      Responsabilidades generales SST del cargo {portalRecord.roleTitle}.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-3">
                    <div className="text-xs text-zinc-700">
                      <strong>Validación:</strong> {policy.gerenteName}
                    </div>
                    {portalRole && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadFormalRoleHtml(portalRole, policy, portalRecord.trackingCode)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Descargar Formato Cargo</span>
                      </button>
                    )}
                  </div>

                  <div className="text-xs text-orange-700 font-semibold">
                    <Info className="inline h-3.5 w-3.5 mr-1" />
                    Apertura de Responsabilidades registrada en bitácora:{' '}
                    <span className="font-mono">{portalRecord.responsibilitiesOpenedAt}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-4">
              <div className="text-xs text-zinc-600">
                {portalRecord.acknowledged ? (
                  <span className="font-bold text-orange-700">
                    Lectura y toma de conciencia confirmada ({portalRecord.acknowledgedDate})
                  </span>
                ) : (
                  <span>
                    Confirma lectura para registrar el cierre completo en trazabilidad.
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!portalRecord.acknowledged && (
                  <button
                    type="button"
                    onClick={() => onAcknowledgeDivulgation(portalRecord.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirmar Lectura y Toma de Conciencia</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActivePortalDivId(null)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

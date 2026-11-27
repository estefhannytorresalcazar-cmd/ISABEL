import { useEffect, useState } from 'react';
import { NewDishModal, NewOrderModal, NewReservationModal } from './components/ActionModals';
import { TopBar } from './components/TopBar';
import { VerticalSidebar } from './components/VerticalSidebar';
import { AnnualPlanView } from './components/views/AnnualPlanView';
import { CajaReportesView } from './components/views/CajaReportesView';
import { ConfiguracionView } from './components/views/ConfiguracionView';
import { DashboardOverview } from './components/views/DashboardOverview';
import { GoogleSheetsView } from './components/views/GoogleSheetsView';
import { Gtc45MatrixView } from './components/views/Gtc45MatrixView';
import { InventarioView } from './components/views/InventarioView';
import { MenuModuleView } from './components/views/MenuModuleView';
import { NormogramaView } from './components/views/NormogramaView';
import { ObservationalDiagnosisView } from './components/views/ObservationalDiagnosisView';
import { PsychosocialView } from './components/views/PsychosocialView';
import { SalonPedidosView } from './components/views/SalonPedidosView';
import { SstModuleView } from './components/views/SstModuleView';
import {
  INITIAL_ANNUAL_PLAN_ACTIVITIES,
  INITIAL_ANNUAL_PLAN_OBJECTIVES,
} from './data/annualPlanData';
import { INITIAL_GTC45_RISKS } from './data/gtc45Data';
import {
  INITIAL_OBSERVATIONAL_CRITERIA,
  INITIAL_OBSERVATIONAL_METADATA,
  OBSERVATIONAL_BLOCKS,
  OBSERVATIONAL_CHAPTERS,
} from './data/observationalDiagnosisData';
import {
  INITIAL_COMPANY_PROFILE,
  INITIAL_NORMOGRAMA,
  SECTOR_SPECIFIC_NORMS,
  TRANSVERSAL_NORMS,
} from './data/normogramaData';
import {
  INITIAL_DIVULGATION_RECORDS,
  INITIAL_DOCUMENT_VERIFICATIONS,
  INITIAL_ORG_ROLES,
  INITIAL_SST_POLICY,
  INITIAL_STAKEHOLDERS,
  INITIAL_TRACE_EVENTS,
} from './data/sstModuleData';
import {
  INITIAL_PSYCHOSOCIAL_ACTIONS,
  INITIAL_PSYCHOSOCIAL_EVALUATIONS,
} from './data/psychosocialData';
import {
  INITIAL_CASH_MOVEMENTS,
  INITIAL_INVENTORY,
  INITIAL_MENU_ITEMS,
  INITIAL_ORDERS,
  INITIAL_RESERVATIONS,
  INITIAL_SETTINGS,
  INITIAL_STAFF,
  INITIAL_SUPPLIERS,
  INITIAL_TABLES,
} from './data/initialData';
import {
  AnnualPlanActivity,
  AnnualPlanObjective,
  CashMovement,
  CompanyNormProfile,
  DiningTable,
  DivulgationRecord,
  DocumentVerificationItem,
  GastrobarSettings,
  Gtc45RiskEntry,
  InventoryItem,
  KitchenOrder,
  MenuCategory,
  MenuItem,
  NavSectionId,
  NormogramaEntry,
  ObservationalCriterion,
  ObservationalMetadata,
  OrderItem,
  OrderStatus,
  OrgChartRole,
  PsychosocialEvaluation,
  PsychosocialInterventionAction,
  Reservation,
  ReservationStatus,
  SstPolicyConfig,
  StaffMember,
  StakeholderEntry,
  Supplier,
  TableStatus,
  TraceAuditEvent,
} from './types/gastrobar';
import { evaluateGtc45Risk } from './utils/gtc45Math';

const STORAGE_KEY = 'palos_llanos_gastrobar_v1';

interface PersistedState {
  gtc45Risks: Gtc45RiskEntry[];
  stakeholders: StakeholderEntry[];
  sstPolicy: SstPolicyConfig;
  orgRoles: OrgChartRole[];
  verifications: DocumentVerificationItem[];
  divulgations: DivulgationRecord[];
  traceEvents: TraceAuditEvent[];
  companyNormProfile: CompanyNormProfile;
  normograma: NormogramaEntry[];
  psychosocialEvaluations: PsychosocialEvaluation[];
  psychosocialActions: PsychosocialInterventionAction[];
  annualPlanObjectives: AnnualPlanObjective[];
  annualPlanActivities: AnnualPlanActivity[];
  observationalMetadata: ObservationalMetadata;
  observationalCriteria: ObservationalCriterion[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  orders: KitchenOrder[];
  reservations: Reservation[];
  inventory: InventoryItem[];
  suppliers: Supplier[];
  cashMovements: CashMovement[];
  staff: StaffMember[];
  settings: GastrobarSettings;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const normalizedRoles: OrgChartRole[] = (parsed.orgRoles ?? INITIAL_ORG_ROLES).map((role) => {
        const fallbackRole = INITIAL_ORG_ROLES.find((r) => r.id === role.id);
        return {
          ...role,
          workerEmail:
            role.workerEmail ||
            fallbackRole?.workerEmail ||
            `${role.id.replace('role-', '')}@palosllanos.com`,
        };
      });

      const normalizedDivulgations: DivulgationRecord[] = (
        parsed.divulgations ?? INITIAL_DIVULGATION_RECORDS
      ).map((div, idx) => {
        const matchedRole = normalizedRoles.find(
          (r) => r.id === div.roleId || r.title === div.roleTitle
        );
        return {
          ...div,
          trackingCode: div.trackingCode || `TRZ-2026-${String(200 + idx).padStart(4, '0')}`,
          workerEmail: div.workerEmail || matchedRole?.workerEmail || 'personal@palosllanos.com',
          roleId: div.roleId || matchedRole?.id || 'role-mesero',
          sentAt: div.sentAt || `${div.sentDate || '2026-11-26'} 08:00:00`,
          emailOpened: div.emailOpened ?? Boolean(div.acknowledged),
          policyOpened: div.policyOpened ?? Boolean(div.acknowledged),
          responsibilitiesOpened: div.responsibilitiesOpened ?? Boolean(div.acknowledged),
        };
      });

      return {
        gtc45Risks: parsed.gtc45Risks ?? INITIAL_GTC45_RISKS,
        stakeholders: parsed.stakeholders ?? INITIAL_STAKEHOLDERS,
        sstPolicy: {
          ...INITIAL_SST_POLICY,
          ...(parsed.sstPolicy ?? {}),
          autoSendOnSign: parsed.sstPolicy?.autoSendOnSign ?? INITIAL_SST_POLICY.autoSendOnSign,
        },
        orgRoles: normalizedRoles,
        verifications: parsed.verifications ?? INITIAL_DOCUMENT_VERIFICATIONS,
        divulgations: normalizedDivulgations,
        traceEvents: parsed.traceEvents ?? INITIAL_TRACE_EVENTS,
        companyNormProfile: parsed.companyNormProfile ?? INITIAL_COMPANY_PROFILE,
        normograma: parsed.normograma ?? INITIAL_NORMOGRAMA,
        psychosocialEvaluations:
          parsed.psychosocialEvaluations ?? INITIAL_PSYCHOSOCIAL_EVALUATIONS,
        psychosocialActions:
          parsed.psychosocialActions ?? INITIAL_PSYCHOSOCIAL_ACTIONS,
        annualPlanObjectives:
          parsed.annualPlanObjectives ?? INITIAL_ANNUAL_PLAN_OBJECTIVES,
        annualPlanActivities:
          parsed.annualPlanActivities ?? INITIAL_ANNUAL_PLAN_ACTIVITIES,
        observationalMetadata:
          parsed.observationalMetadata ?? INITIAL_OBSERVATIONAL_METADATA,
        observationalCriteria:
          parsed.observationalCriteria ?? INITIAL_OBSERVATIONAL_CRITERIA,
        menuItems: parsed.menuItems ?? INITIAL_MENU_ITEMS,
        tables: parsed.tables ?? INITIAL_TABLES,
        orders: parsed.orders ?? INITIAL_ORDERS,
        reservations: parsed.reservations ?? INITIAL_RESERVATIONS,
        inventory: parsed.inventory ?? INITIAL_INVENTORY,
        suppliers: parsed.suppliers ?? INITIAL_SUPPLIERS,
        cashMovements: parsed.cashMovements ?? INITIAL_CASH_MOVEMENTS,
        staff: parsed.staff ?? INITIAL_STAFF,
        settings: parsed.settings ?? INITIAL_SETTINGS,
      };
    }
  } catch {
    // Fallback to defaults if storage unavailable or corrupted
  }
  return {
    gtc45Risks: INITIAL_GTC45_RISKS,
    stakeholders: INITIAL_STAKEHOLDERS,
    sstPolicy: INITIAL_SST_POLICY,
    orgRoles: INITIAL_ORG_ROLES,
    verifications: INITIAL_DOCUMENT_VERIFICATIONS,
    divulgations: INITIAL_DIVULGATION_RECORDS,
    traceEvents: INITIAL_TRACE_EVENTS,
    companyNormProfile: INITIAL_COMPANY_PROFILE,
    normograma: INITIAL_NORMOGRAMA,
    psychosocialEvaluations: INITIAL_PSYCHOSOCIAL_EVALUATIONS,
    psychosocialActions: INITIAL_PSYCHOSOCIAL_ACTIONS,
    annualPlanObjectives: INITIAL_ANNUAL_PLAN_OBJECTIVES,
    annualPlanActivities: INITIAL_ANNUAL_PLAN_ACTIVITIES,
    observationalMetadata: INITIAL_OBSERVATIONAL_METADATA,
    observationalCriteria: INITIAL_OBSERVATIONAL_CRITERIA,
    menuItems: INITIAL_MENU_ITEMS,
    tables: INITIAL_TABLES,
    orders: INITIAL_ORDERS,
    reservations: INITIAL_RESERVATIONS,
    inventory: INITIAL_INVENTORY,
    suppliers: INITIAL_SUPPLIERS,
    cashMovements: INITIAL_CASH_MOVEMENTS,
    staff: INITIAL_STAFF,
    settings: INITIAL_SETTINGS,
  };
}

function getModuleForSection(section: NavSectionId): string | null {
  if (section.startsWith('gtc45-')) return 'gtc45';
  if (section.startsWith('sst-')) return 'sst';
  if (section.startsWith('normograma-')) return 'normograma';
  if (section.startsWith('psico-')) return 'psico';
  if (section.startsWith('plan-anual-')) return 'plan-anual';
  if (section.startsWith('diagnostico-')) return 'diagnostico';
  if (section.startsWith('sheets-')) return 'sheets';
  if (section.startsWith('carta-')) return 'carta';
  if (section.startsWith('salon-')) return 'salon';
  if (section.startsWith('inventario-')) return 'inventario';
  if (section.startsWith('caja-')) return 'caja';
  if (section.startsWith('admin-')) return 'admin';
  return null;
}

function formatCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function formatTimestampNow(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const timePart = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  return `${datePart} ${timePart}`;
}

function createTrackingCode(offset = 0): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(1000 + ((Date.now() + offset * 73) % 8999));
  return `TRZ-${year}-${String(randomSuffix).padStart(4, '0')}`;
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeSection, setActiveSection] = useState<NavSectionId>('resumen');
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    gtc45: true,
    sst: true,
    normograma: true,
    psico: true,
    'plan-anual': true,
    diagnostico: true,
    sheets: true,
    carta: false,
    salon: false,
    inventario: false,
    caja: false,
    admin: false,
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Modals
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderModalTable, setOrderModalTable] = useState<number | undefined>(undefined);
  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [dishModalCategory, setDishModalCategory] = useState<MenuCategory>(MenuCategory.BRASA);
  const [reservationModalOpen, setReservationModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const handleSelectSection = (section: NavSectionId) => {
    setActiveSection(section);
    const mod = getModuleForSection(section);
    if (mod) {
      setExpandedModules((prev) => ({ ...prev, [mod]: true }));
    }
  };

  const handleToggleModule = (moduleId: string) => {
    setExpandedModules((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
  };

  const handleExpandAll = (expand: boolean) => {
    setExpandedModules({
      gtc45: expand,
      sst: expand,
      normograma: expand,
      psico: expand,
      'plan-anual': expand,
      diagnostico: expand,
      sheets: expand,
      carta: expand,
      salon: expand,
      inventario: expand,
      caja: expand,
      admin: expand,
    });
  };

  // Normograma Actions
  const handleUpdateProfileAndAdapt = (
    nextProfile: CompanyNormProfile,
    adaptNorms: boolean
  ) => {
    setState((prev) => {
      if (!adaptNorms) {
        return { ...prev, companyNormProfile: nextProfile };
      }
      const sectorPresetIds = new Set(
        Object.values(SECTOR_SPECIFIC_NORMS)
          .flat()
          .map((n) => n.id)
      );
      const customAndTransversal = prev.normograma.filter(
        (n) => !sectorPresetIds.has(n.id)
      );
      const existingIds = new Set(customAndTransversal.map((n) => n.id));
      const missingTransversal = TRANSVERSAL_NORMS.filter(
        (t) => !existingIds.has(t.id)
      );
      const sectorNorms =
        nextProfile.sector === 'Transversal (Toda Empresa)'
          ? []
          : SECTOR_SPECIFIC_NORMS[nextProfile.sector] ?? [];

      return {
        ...prev,
        companyNormProfile: nextProfile,
        normograma: [...sectorNorms, ...customAndTransversal, ...missingTransversal],
      };
    });
  };

  const handleAddNorm = (norm: Omit<NormogramaEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      normograma: [{ ...norm, id: `norm-custom-${Date.now()}` }, ...prev.normograma],
    }));
  };

  const handleUpdateNorm = (updated: NormogramaEntry) => {
    setState((prev) => ({
      ...prev,
      normograma: prev.normograma.map((n) => (n.id === updated.id ? updated : n)),
    }));
  };

  const handleDeleteNorm = (id: string) => {
    setState((prev) => ({
      ...prev,
      normograma: prev.normograma.filter((n) => n.id !== id),
    }));
  };

  // Psychosocial Risk Battery Actions
  const handleAddPsychosocialEvaluation = (
    evaluation: Omit<PsychosocialEvaluation, 'id'>
  ) => {
    setState((prev) => ({
      ...prev,
      psychosocialEvaluations: [
        { ...evaluation, id: `psi-${Date.now()}` },
        ...prev.psychosocialEvaluations,
      ],
    }));
  };

  const handleDeletePsychosocialEvaluation = (id: string) => {
    setState((prev) => ({
      ...prev,
      psychosocialEvaluations: prev.psychosocialEvaluations.filter((e) => e.id !== id),
    }));
  };

  const handleAddPsychosocialAction = (
    action: Omit<PsychosocialInterventionAction, 'id'>
  ) => {
    setState((prev) => ({
      ...prev,
      psychosocialActions: [
        { ...action, id: `act-psi-${Date.now()}` },
        ...prev.psychosocialActions,
      ],
    }));
  };

  const handleUpdatePsychosocialAction = (updated: PsychosocialInterventionAction) => {
    setState((prev) => ({
      ...prev,
      psychosocialActions: prev.psychosocialActions.map((a) =>
        a.id === updated.id ? updated : a
      ),
    }));
  };

  const handleDeletePsychosocialAction = (id: string) => {
    setState((prev) => ({
      ...prev,
      psychosocialActions: prev.psychosocialActions.filter((a) => a.id !== id),
    }));
  };

  // Plan Anual de Trabajo Actions
  const handleAddAnnualObjective = (obj: Omit<AnnualPlanObjective, 'id'>) => {
    setState((prev) => ({
      ...prev,
      annualPlanObjectives: [
        { ...obj, id: `obj-${Date.now()}` },
        ...prev.annualPlanObjectives,
      ],
    }));
  };

  const handleDeleteAnnualObjective = (id: string) => {
    setState((prev) => ({
      ...prev,
      annualPlanObjectives: prev.annualPlanObjectives.filter((o) => o.id !== id),
    }));
  };

  const handleAddAnnualActivity = (act: Omit<AnnualPlanActivity, 'id'>) => {
    setState((prev) => ({
      ...prev,
      annualPlanActivities: [
        { ...act, id: `pat-${Date.now()}` },
        ...prev.annualPlanActivities,
      ],
    }));
  };

  const handleUpdateAnnualActivity = (updated: AnnualPlanActivity) => {
    setState((prev) => ({
      ...prev,
      annualPlanActivities: prev.annualPlanActivities.map((a) =>
        a.id === updated.id ? updated : a
      ),
    }));
  };

  const handleDeleteAnnualActivity = (id: string) => {
    setState((prev) => ({
      ...prev,
      annualPlanActivities: prev.annualPlanActivities.filter((a) => a.id !== id),
    }));
  };

  // Batch Import Handlers from Google Sheets
  const handleImportGtc45Risks = (rows: Omit<Gtc45RiskEntry, 'id'>[]) => {
    const base = Date.now();
    const nextRows: Gtc45RiskEntry[] = rows.map((r, idx) => ({
      ...r,
      id: `gtc-imp-${base}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      gtc45Risks: [...nextRows, ...prev.gtc45Risks],
    }));
  };

  const handleImportNorms = (rows: Omit<NormogramaEntry, 'id'>[]) => {
    const base = Date.now();
    const nextRows: NormogramaEntry[] = rows.map((r, idx) => ({
      ...r,
      id: `norm-imp-${base}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      normograma: [...nextRows, ...prev.normograma],
    }));
  };

  const handleImportAnnualActivities = (rows: Omit<AnnualPlanActivity, 'id'>[]) => {
    const base = Date.now();
    const nextRows: AnnualPlanActivity[] = rows.map((r, idx) => ({
      ...r,
      id: `pat-imp-${base}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      annualPlanActivities: [...nextRows, ...prev.annualPlanActivities],
    }));
  };

  // Observational Diagnosis (SENA) Actions & Cross-Module Articulation
  const handleUpdateObservationalMetadata = (next: ObservationalMetadata) => {
    setState((prev) => ({ ...prev, observationalMetadata: next }));
  };

  const handleUpdateObservationalCriterion = (updated: ObservationalCriterion) => {
    setState((prev) => ({
      ...prev,
      observationalCriteria: prev.observationalCriteria.map((c) =>
        c.id === updated.id ? updated : c
      ),
    }));
  };

  const handlePushDiagnosisToAnnualPlan = (
    candidates: Omit<AnnualPlanActivity, 'id'>[]
  ): number => {
    const existingCodes = new Set(state.annualPlanActivities.map((a) => a.code));
    const toAdd = candidates.filter((c) => !existingCodes.has(c.code));
    if (toAdd.length === 0) return 0;
    const base = Date.now();
    const created: AnnualPlanActivity[] = toAdd.map((item, idx) => ({
      ...item,
      id: `pat-sena-${base}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      annualPlanActivities: [...created, ...prev.annualPlanActivities],
    }));
    return created.length;
  };

  const handlePushDiagnosisToGtc45 = (
    candidates: Omit<Gtc45RiskEntry, 'id'>[]
  ): number => {
    const existingActivities = new Set(state.gtc45Risks.map((r) => r.activity));
    const toAdd = candidates.filter((c) => !existingActivities.has(c.activity));
    if (toAdd.length === 0) return 0;
    const base = Date.now();
    const created: Gtc45RiskEntry[] = toAdd.map((item, idx) => ({
      ...item,
      id: `gtc-sena-${base}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      gtc45Risks: [...created, ...prev.gtc45Risks],
    }));
    return created.length;
  };

  // SST PHVA Module Actions
  const handleAddStakeholder = (entry: Omit<StakeholderEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      stakeholders: [{ ...entry, id: `stk-${Date.now()}` }, ...prev.stakeholders],
    }));
  };

  const handleDeleteStakeholder = (id: string) => {
    setState((prev) => ({
      ...prev,
      stakeholders: prev.stakeholders.filter((s) => s.id !== id),
    }));
  };

  const buildRoleDispatchBundle = (
    role: OrgChartRole,
    workerNameOverride?: string,
    workerEmailOverride?: string,
    offset = 0
  ): { record: DivulgationRecord; event: TraceAuditEvent } => {
    const nowStamp = formatTimestampNow();
    const todayIso = nowStamp.slice(0, 10);
    const trackingCode = createTrackingCode(offset);
    const workerName = workerNameOverride?.trim() || role.assignedPerson;
    const workerEmail = workerEmailOverride?.trim() || role.workerEmail;
    const uid = `${Date.now()}-${offset}-${Math.floor(Math.random() * 1000)}`;

    const record: DivulgationRecord = {
      id: `div-auto-${uid}`,
      trackingCode,
      workerName,
      workerEmail,
      roleId: role.id,
      roleTitle: role.title,
      documentTitle: `Doc. 1: Política de SST · Doc. 2: Responsabilidades ${role.title}`,
      channel: 'Correo Automático SG-SST',
      sentDate: todayIso,
      sentAt: nowStamp,
      emailOpened: false,
      policyOpened: false,
      responsibilitiesOpened: false,
      acknowledged: false,
    };

    const event: TraceAuditEvent = {
      id: `evt-${uid}`,
      timestamp: nowStamp,
      trackingCode,
      workerName,
      workerEmail,
      roleTitle: role.title,
      eventType: 'ENVÍO AUTOMÁTICO',
      detail: `Enviados 2 documentos formales separados al correo (${workerEmail}): Política de SST (SST-POL-01) y Carta de Responsabilidades de ${role.title}.`,
    };

    return { record, event };
  };

  const handleUpdateSstPolicy = (nextPolicy: SstPolicyConfig) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const newlySigned = nextPolicy.signedByGerente && !prev.sstPolicy.signedByGerente;
      const shouldAutoSend = newlySigned && nextPolicy.autoSendOnSign;

      let nextDivulgations = prev.divulgations;
      let nextTraceEvents = prev.traceEvents;

      if (shouldAutoSend) {
        const bundles = prev.orgRoles.map((role, idx) =>
          buildRoleDispatchBundle(role, undefined, undefined, idx + 1)
        );
        const newRecords = bundles.map((b) => b.record);
        const newEvents = bundles.map((b) => b.event);
        const unconfirmedDispatchedRoleIds = new Set(newRecords.map((r) => r.roleId));
        const retained = prev.divulgations.filter(
          (d) => d.acknowledged || !unconfirmedDispatchedRoleIds.has(d.roleId)
        );
        nextDivulgations = [...newRecords, ...retained];
        nextTraceEvents = [...newEvents, ...prev.traceEvents];
      }

      return {
        ...prev,
        sstPolicy: nextPolicy,
        verifications: prev.verifications.map((doc) =>
          doc.code === 'SST-POL-01'
            ? {
                ...doc,
                signedByGerente: nextPolicy.signedByGerente,
                validationDate: nextPolicy.signedByGerente ? nextPolicy.issueDate || todayIso : '',
                validUntil: nextPolicy.validUntil,
              }
            : doc
        ),
        divulgations: nextDivulgations,
        traceEvents: nextTraceEvents,
      };
    });
  };

  const handleUpdateOrgRole = (updatedRole: OrgChartRole) => {
    setState((prev) => ({
      ...prev,
      orgRoles: prev.orgRoles.map((r) => (r.id === updatedRole.id ? updatedRole : r)),
    }));
  };

  const handleToggleDocumentSign = (docId: string) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const nextDocs = prev.verifications.map((doc) =>
        doc.id === docId
          ? {
              ...doc,
              signedByGerente: !doc.signedByGerente,
              validationDate: !doc.signedByGerente ? todayIso : '',
            }
          : doc
      );
      const polDoc = nextDocs.find((d) => d.code === 'SST-POL-01');
      const policyJustSigned =
        Boolean(polDoc?.signedByGerente) && !prev.sstPolicy.signedByGerente;

      let nextDivulgations = prev.divulgations;
      let nextTraceEvents = prev.traceEvents;

      if (policyJustSigned && prev.sstPolicy.autoSendOnSign) {
        const bundles = prev.orgRoles.map((role, idx) =>
          buildRoleDispatchBundle(role, undefined, undefined, idx + 1)
        );
        const newRecords = bundles.map((b) => b.record);
        const newEvents = bundles.map((b) => b.event);
        const dispatchedRoleIds = new Set(newRecords.map((r) => r.roleId));
        const retained = prev.divulgations.filter(
          (d) => d.acknowledged || !dispatchedRoleIds.has(d.roleId)
        );
        nextDivulgations = [...newRecords, ...retained];
        nextTraceEvents = [...newEvents, ...prev.traceEvents];
      }

      return {
        ...prev,
        verifications: nextDocs,
        sstPolicy: polDoc
          ? { ...prev.sstPolicy, signedByGerente: polDoc.signedByGerente }
          : prev.sstPolicy,
        divulgations: nextDivulgations,
        traceEvents: nextTraceEvents,
      };
    });
  };

  const handleUpdateDocumentDates = (docId: string, validUntil: string) => {
    setState((prev) => ({
      ...prev,
      verifications: prev.verifications.map((d) =>
        d.id === docId ? { ...d, validUntil } : d
      ),
    }));
  };

  const handleAddDocumentCheck = (doc: Omit<DocumentVerificationItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      verifications: [{ ...doc, id: `doc-${Date.now()}` }, ...prev.verifications],
    }));
  };

  const handleDispatchAllRolesEmail = () => {
    setState((prev) => {
      const bundles = prev.orgRoles.map((role, idx) =>
        buildRoleDispatchBundle(role, undefined, undefined, idx + 1)
      );
      const newRecords = bundles.map((b) => b.record);
      const newEvents = bundles.map((b) => b.event);
      const dispatchedRoleIds = new Set(newRecords.map((r) => r.roleId));
      const retained = prev.divulgations.filter(
        (d) => d.acknowledged || !dispatchedRoleIds.has(d.roleId)
      );
      return {
        ...prev,
        divulgations: [...newRecords, ...retained],
        traceEvents: [...newEvents, ...prev.traceEvents],
      };
    });
  };

  const handleDispatchSingleRoleEmail = (role: OrgChartRole) => {
    setState((prev) => {
      const { record, event } = buildRoleDispatchBundle(role, undefined, undefined, 1);
      const retained = prev.divulgations.filter(
        (d) => d.acknowledged || d.roleId !== role.id
      );
      return {
        ...prev,
        divulgations: [record, ...retained],
        traceEvents: [event, ...prev.traceEvents],
      };
    });
  };

  const handleAddManualDispatch = (
    workerName: string,
    workerEmail: string,
    roleId: string
  ) => {
    setState((prev) => {
      const role = prev.orgRoles.find((r) => r.id === roleId) ?? prev.orgRoles[0];
      if (!role) return prev;
      const { record, event } = buildRoleDispatchBundle(role, workerName, workerEmail, 1);
      return {
        ...prev,
        divulgations: [record, ...prev.divulgations],
        traceEvents: [event, ...prev.traceEvents],
      };
    });
  };

  const handleRecordEmailOpen = (divId: string) => {
    const nowStamp = formatTimestampNow();
    setState((prev) => {
      const target = prev.divulgations.find((d) => d.id === divId);
      if (!target || target.emailOpened) return prev;
      const event: TraceAuditEvent = {
        id: `evt-mail-${Date.now()}`,
        timestamp: nowStamp,
        trackingCode: target.trackingCode,
        workerName: target.workerName,
        workerEmail: target.workerEmail,
        roleTitle: target.roleTitle,
        eventType: 'CORREO ABIERTO',
        detail:
          'El trabajador abrió el correo electrónico oficial con los 2 documentos formales adjuntos.',
      };
      return {
        ...prev,
        divulgations: prev.divulgations.map((d) =>
          d.id === divId ? { ...d, emailOpened: true, emailOpenedAt: nowStamp } : d
        ),
        traceEvents: [event, ...prev.traceEvents],
      };
    });
  };

  const handleRecordPolicyOpen = (divId: string) => {
    const nowStamp = formatTimestampNow();
    setState((prev) => {
      const target = prev.divulgations.find((d) => d.id === divId);
      if (!target || target.policyOpened) return prev;
      const newEvents: TraceAuditEvent[] = [
        {
          id: `evt-pol-${Date.now()}`,
          timestamp: nowStamp,
          trackingCode: target.trackingCode,
          workerName: target.workerName,
          workerEmail: target.workerEmail,
          roleTitle: target.roleTitle,
          eventType: 'POLÍTICA SST ABIERTA',
          detail:
            'Abrió el Documento Formal #1 por separado: Política de Seguridad y Salud en el Trabajo (SST-POL-01).',
        },
      ];
      if (!target.emailOpened) {
        newEvents.push({
          id: `evt-mail-${Date.now()}-auto`,
          timestamp: nowStamp,
          trackingCode: target.trackingCode,
          workerName: target.workerName,
          workerEmail: target.workerEmail,
          roleTitle: target.roleTitle,
          eventType: 'CORREO ABIERTO',
          detail:
            'Apertura de correo registrada automáticamente al acceder al Documento #1.',
        });
      }
      return {
        ...prev,
        divulgations: prev.divulgations.map((d) =>
          d.id === divId
            ? {
                ...d,
                emailOpened: true,
                emailOpenedAt: d.emailOpenedAt ?? nowStamp,
                policyOpened: true,
                policyOpenedAt: nowStamp,
              }
            : d
        ),
        traceEvents: [...newEvents, ...prev.traceEvents],
      };
    });
  };

  const handleRecordResponsibilitiesOpen = (divId: string) => {
    const nowStamp = formatTimestampNow();
    setState((prev) => {
      const target = prev.divulgations.find((d) => d.id === divId);
      if (!target || target.responsibilitiesOpened) return prev;
      const newEvents: TraceAuditEvent[] = [
        {
          id: `evt-resp-${Date.now()}`,
          timestamp: nowStamp,
          trackingCode: target.trackingCode,
          workerName: target.workerName,
          workerEmail: target.workerEmail,
          roleTitle: target.roleTitle,
          eventType: 'RESPONSABILIDADES ABIERTAS',
          detail: `Abrió el Documento Formal #2 por separado: Funciones y Responsabilidades SST del cargo ${target.roleTitle}.`,
        },
      ];
      if (!target.emailOpened) {
        newEvents.push({
          id: `evt-mail-${Date.now()}-auto`,
          timestamp: nowStamp,
          trackingCode: target.trackingCode,
          workerName: target.workerName,
          workerEmail: target.workerEmail,
          roleTitle: target.roleTitle,
          eventType: 'CORREO ABIERTO',
          detail:
            'Apertura de correo registrada automáticamente al acceder al Documento #2.',
        });
      }
      return {
        ...prev,
        divulgations: prev.divulgations.map((d) =>
          d.id === divId
            ? {
                ...d,
                emailOpened: true,
                emailOpenedAt: d.emailOpenedAt ?? nowStamp,
                responsibilitiesOpened: true,
                responsibilitiesOpenedAt: nowStamp,
              }
            : d
        ),
        traceEvents: [...newEvents, ...prev.traceEvents],
      };
    });
  };

  const handleAcknowledgeDivulgation = (id: string) => {
    const nowStamp = formatTimestampNow();
    setState((prev) => {
      const target = prev.divulgations.find((d) => d.id === id);
      if (!target || target.acknowledged) return prev;
      const event: TraceAuditEvent = {
        id: `evt-ack-${Date.now()}`,
        timestamp: nowStamp,
        trackingCode: target.trackingCode,
        workerName: target.workerName,
        workerEmail: target.workerEmail,
        roleTitle: target.roleTitle,
        eventType: 'LECTURA CONFIRMADA',
        detail: `Confirmó lectura integral y toma de conciencia de la Política de SST y Responsabilidades de ${target.roleTitle}.`,
      };
      return {
        ...prev,
        divulgations: prev.divulgations.map((d) =>
          d.id === id
            ? {
                ...d,
                emailOpened: true,
                emailOpenedAt: d.emailOpenedAt ?? nowStamp,
                policyOpened: true,
                policyOpenedAt: d.policyOpenedAt ?? nowStamp,
                responsibilitiesOpened: true,
                responsibilitiesOpenedAt: d.responsibilitiesOpenedAt ?? nowStamp,
                acknowledged: true,
                acknowledgedDate: nowStamp,
                comprehensionScore: '100% · Firmado digitalmente',
              }
            : d
        ),
        traceEvents: [event, ...prev.traceEvents],
      };
    });
  };

  // GTC 45 Risk Matrix Actions
  const handleAddGtc45Risk = (risk: Omit<Gtc45RiskEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      gtc45Risks: [{ ...risk, id: `gtc-${Date.now()}` }, ...prev.gtc45Risks],
    }));
  };

  const handleUpdateGtc45Risk = (updated: Gtc45RiskEntry) => {
    setState((prev) => ({
      ...prev,
      gtc45Risks: prev.gtc45Risks.map((r) => (r.id === updated.id ? updated : r)),
    }));
  };

  const handleDeleteGtc45Risk = (id: string) => {
    setState((prev) => ({
      ...prev,
      gtc45Risks: prev.gtc45Risks.filter((r) => r.id !== id),
    }));
  };

  // Menu Actions
  const handleToggleDishAvailability = (id: string) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((item) =>
        item.id === id ? { ...item, available: !item.available } : item
      ),
    }));
  };

  const handleUpdateDishPrice = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((item) =>
        item.id === id
          ? { ...item, price: Math.max(1, Number((item.price + delta).toFixed(2))) }
          : item
      ),
    }));
  };

  const handleDeleteDish = (id: string) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((item) => item.id !== id),
    }));
  };

  const handleCreateDish = (dish: Omit<MenuItem, 'id' | 'soldToday'>) => {
    const newItem: MenuItem = {
      ...dish,
      id: `m-${Date.now()}`,
      soldToday: 0,
    };
    setState((prev) => ({
      ...prev,
      menuItems: [newItem, ...prev.menuItems],
    }));
  };

  // Tables & Orders Actions
  const handleChangeTableStatus = (tableId: string, nextStatus: TableStatus) => {
    const timeNow = formatCurrentTime();
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id !== tableId) return t;
        if (nextStatus === TableStatus.LIBRE) {
          return {
            ...t,
            status: TableStatus.LIBRE,
            currentGuestCount: 0,
            currentTotal: 0,
            openedAt: undefined,
            waiter: undefined,
          };
        }
        return {
          ...t,
          status: nextStatus,
          currentGuestCount: t.currentGuestCount || t.capacity,
          waiter: t.waiter || 'Carlos Méndez',
          openedAt: t.openedAt || timeNow,
        };
      }),
    }));
  };

  const handleSettleTable = (tableId: string) => {
    const timeNow = formatCurrentTime();
    setState((prev) => {
      const target = prev.tables.find((t) => t.id === tableId);
      if (!target) return prev;

      const movement: CashMovement = {
        id: `cm-${Date.now()}`,
        time: timeNow,
        type: 'Ingreso',
        concept: `Cobro Mesa ${target.number} · ${target.zone}`,
        method: 'Tarjeta',
        amount: target.currentTotal > 0 ? target.currentTotal : 25.0,
        responsible: target.waiter || 'Caja Principal',
      };

      return {
        ...prev,
        cashMovements: [movement, ...prev.cashMovements],
        tables: prev.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                status: TableStatus.LIBRE,
                currentGuestCount: 0,
                currentTotal: 0,
                openedAt: undefined,
                waiter: undefined,
              }
            : t
        ),
      };
    });
  };

  const handleAdvanceOrder = (orderId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => {
        if (ord.id !== orderId) return ord;
        const nextStatus =
          ord.status === OrderStatus.PREPARACION
            ? OrderStatus.LISTO
            : OrderStatus.ENTREGADO;
        return { ...ord, status: nextStatus };
      }),
    }));
  };

  const handleCreateOrder = (
    tableNumber: number,
    waiter: string,
    items: OrderItem[]
  ) => {
    const timeNow = formatCurrentTime();
    const orderTotal = items.reduce(
      (acc, item) => acc + item.quantity * item.unitPrice,
      0
    );
    const codeNumber = Math.floor(1050 + Math.random() * 890);

    const newOrder: KitchenOrder = {
      id: `ord-${Date.now()}`,
      code: `CMD-${codeNumber}`,
      tableNumber,
      waiter,
      createdAt: timeNow,
      status: OrderStatus.PREPARACION,
      items,
      total: orderTotal,
    };

    setState((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
      tables: prev.tables.map((t) =>
        t.number === tableNumber
          ? {
              ...t,
              status: TableStatus.OCUPADA,
              waiter,
              openedAt: t.openedAt || timeNow,
              currentGuestCount: t.currentGuestCount || 2,
              currentTotal: Number((t.currentTotal + orderTotal).toFixed(2)),
            }
          : t
      ),
      menuItems: prev.menuItems.map((m) => {
        const ordered = items.find((i) => i.menuItemId === m.id);
        return ordered ? { ...m, soldToday: m.soldToday + ordered.quantity } : m;
      }),
    }));
  };

  // Reservations Actions
  const handleUpdateReservationStatus = (
    resId: string,
    status: ReservationStatus
  ) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.id === resId ? { ...r, status } : r
      ),
    }));
  };

  const handleCreateReservation = (
    res: Omit<Reservation, 'id' | 'status'>
  ) => {
    const newRes: Reservation = {
      ...res,
      id: `res-${Date.now()}`,
      status: ReservationStatus.CONFIRMADA,
    };
    setState((prev) => ({
      ...prev,
      reservations: [newRes, ...prev.reservations],
    }));
  };

  // Inventory & Suppliers Actions
  const handleAdjustStock = (itemId: string, delta: number) => {
    const timeNow = formatCurrentTime();
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) =>
        item.id === itemId
          ? {
              ...item,
              stock: Math.max(0, item.stock + delta),
              lastUpdated: `Hoy ${timeNow}`,
            }
          : item
      ),
    }));
  };

  const handleAddInventoryItem = (
    item: Omit<InventoryItem, 'id' | 'lastUpdated'>
  ) => {
    const timeNow = formatCurrentTime();
    const nextItem: InventoryItem = {
      ...item,
      id: `inv-${Date.now()}`,
      lastUpdated: `Hoy ${timeNow}`,
    };
    setState((prev) => ({
      ...prev,
      inventory: [nextItem, ...prev.inventory],
    }));
  };

  const handleRegisterSupplierOrder = (supplierId: string) => {
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) =>
        s.id === supplierId ? { ...s, lastOrderDate: 'Hoy' } : s
      ),
    }));
  };

  const handleAddSupplier = (
    supplier: Omit<Supplier, 'id' | 'lastOrderDate'>
  ) => {
    const nextSup: Supplier = {
      ...supplier,
      id: `sup-${Date.now()}`,
      lastOrderDate: 'Sin pedidos',
    };
    setState((prev) => ({
      ...prev,
      suppliers: [nextSup, ...prev.suppliers],
    }));
  };

  // Cash Register Actions
  const handleAddCashMovement = (mov: Omit<CashMovement, 'id' | 'time'>) => {
    const nextMov: CashMovement = {
      ...mov,
      id: `cm-${Date.now()}`,
      time: formatCurrentTime(),
    };
    setState((prev) => ({
      ...prev,
      cashMovements: [nextMov, ...prev.cashMovements],
    }));
  };

  // Settings & Staff Actions
  const handleSaveSettings = (next: GastrobarSettings) => {
    setState((prev) => ({ ...prev, settings: next }));
  };

  const handleToggleStaffActive = (staffId: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((m) =>
        m.id === staffId ? { ...m, active: !m.active } : m
      ),
    }));
  };

  const handleToggleStaffShift = (staffId: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((m) =>
        m.id === staffId
          ? {
              ...m,
              shift:
                m.shift === 'Noche (18:00 - 01:00)'
                  ? 'Mañana (11:00 - 18:00)'
                  : 'Noche (18:00 - 01:00)',
            }
          : m
      ),
    }));
  };

  const handleAddStaff = (member: Omit<StaffMember, 'id'>) => {
    setState((prev) => ({
      ...prev,
      staff: [{ ...member, id: `st-${Date.now()}` }, ...prev.staff],
    }));
  };

  const handleResetAllData = () => {
    const resetState: PersistedState = {
      gtc45Risks: INITIAL_GTC45_RISKS,
      stakeholders: INITIAL_STAKEHOLDERS,
      sstPolicy: INITIAL_SST_POLICY,
      orgRoles: INITIAL_ORG_ROLES,
      verifications: INITIAL_DOCUMENT_VERIFICATIONS,
      divulgations: INITIAL_DIVULGATION_RECORDS,
      traceEvents: INITIAL_TRACE_EVENTS,
      companyNormProfile: INITIAL_COMPANY_PROFILE,
      normograma: INITIAL_NORMOGRAMA,
      psychosocialEvaluations: INITIAL_PSYCHOSOCIAL_EVALUATIONS,
      psychosocialActions: INITIAL_PSYCHOSOCIAL_ACTIONS,
      annualPlanObjectives: INITIAL_ANNUAL_PLAN_OBJECTIVES,
      annualPlanActivities: INITIAL_ANNUAL_PLAN_ACTIVITIES,
      observationalMetadata: INITIAL_OBSERVATIONAL_METADATA,
      observationalCriteria: INITIAL_OBSERVATIONAL_CRITERIA,
      menuItems: INITIAL_MENU_ITEMS,
      tables: INITIAL_TABLES,
      orders: INITIAL_ORDERS,
      reservations: INITIAL_RESERVATIONS,
      inventory: INITIAL_INVENTORY,
      suppliers: INITIAL_SUPPLIERS,
      cashMovements: INITIAL_CASH_MOVEMENTS,
      staff: INITIAL_STAFF,
      settings: INITIAL_SETTINGS,
    };
    setState(resetState);
    localStorage.removeItem(STORAGE_KEY);
  };

  const counts = {
    priorityRisks: state.gtc45Risks.filter((r) => {
      const lv = evaluateGtc45Risk(r.nd, r.ne, r.nc).level;
      return lv === 'I' || lv === 'II';
    }).length,
    pendingDocs: state.verifications.filter((d) => !d.signedByGerente).length,
    totalNorms: state.normograma.length,
    psychosocialPriority: state.psychosocialEvaluations.filter(
      (e) => e.generalLevel === 'Riesgo alto' || e.generalLevel === 'Riesgo muy alto'
    ).length,
    annualPlanPending: state.annualPlanActivities.filter(
      (a) => a.year === 2026 && a.status !== 'Ejecutada'
    ).length,
    observationalPriority: state.observationalCriteria.filter(
      (c) => c.score === 1 || c.score === 2
    ).length,
    activeOrders: state.orders.filter((o) => o.status !== OrderStatus.ENTREGADO).length,
    occupiedTables: state.tables.filter(
      (t) => t.status === TableStatus.OCUPADA || t.status === TableStatus.CUENTA
    ).length,
    pendingReservations: state.reservations.filter(
      (r) =>
        r.status === ReservationStatus.CONFIRMADA ||
        r.status === ReservationStatus.PENDIENTE
    ).length,
    lowStock: state.inventory.filter((i) => i.stock <= i.minStock).length,
  };

  const mapCategoryToSection = (cat: MenuCategory): NavSectionId => {
    switch (cat) {
      case MenuCategory.BRASA:
        return 'carta-brasa';
      case MenuCategory.ENTRADAS:
        return 'carta-entradas';
      case MenuCategory.BEBIDAS:
        return 'carta-bebidas';
      case MenuCategory.COMBOS:
        return 'carta-combos';
    }
  };

  const renderMainContent = () => {
    switch (activeSection) {
      case 'gtc45-matriz':
      case 'gtc45-evaluacion':
        return (
          <Gtc45MatrixView
            subView={activeSection}
            risks={state.gtc45Risks}
            onAddRisk={handleAddGtc45Risk}
            onUpdateRisk={handleUpdateGtc45Risk}
            onDeleteRisk={handleDeleteGtc45Risk}
          />
        );

      case 'sst-planear':
      case 'sst-politica':
      case 'sst-organigrama':
      case 'sst-verificar':
      case 'sst-actuar':
        return (
          <SstModuleView
            subView={activeSection}
            stakeholders={state.stakeholders}
            policy={state.sstPolicy}
            orgRoles={state.orgRoles}
            verifications={state.verifications}
            divulgations={state.divulgations}
            traceEvents={state.traceEvents}
            onNavigate={handleSelectSection}
            onAddStakeholder={handleAddStakeholder}
            onDeleteStakeholder={handleDeleteStakeholder}
            onUpdatePolicy={handleUpdateSstPolicy}
            onUpdateOrgRole={handleUpdateOrgRole}
            onToggleDocumentSign={handleToggleDocumentSign}
            onUpdateDocumentDates={handleUpdateDocumentDates}
            onAddDocumentCheck={handleAddDocumentCheck}
            onDispatchAllRolesEmail={handleDispatchAllRolesEmail}
            onDispatchSingleRoleEmail={handleDispatchSingleRoleEmail}
            onAddManualDispatch={handleAddManualDispatch}
            onRecordEmailOpen={handleRecordEmailOpen}
            onRecordPolicyOpen={handleRecordPolicyOpen}
            onRecordResponsibilitiesOpen={handleRecordResponsibilitiesOpen}
            onAcknowledgeDivulgation={handleAcknowledgeDivulgation}
          />
        );

      case 'normograma-matriz':
      case 'normograma-catalogo':
        return (
          <NormogramaView
            subView={activeSection}
            profile={state.companyNormProfile}
            norms={state.normograma}
            onNavigate={handleSelectSection}
            onUpdateProfileAndAdapt={handleUpdateProfileAndAdapt}
            onAddNorm={handleAddNorm}
            onUpdateNorm={handleUpdateNorm}
            onDeleteNorm={handleDeleteNorm}
          />
        );

      case 'psico-evaluaciones':
      case 'psico-intervencion':
        return (
          <PsychosocialView
            subView={activeSection}
            evaluations={state.psychosocialEvaluations}
            actions={state.psychosocialActions}
            orgRoles={state.orgRoles}
            companyName={state.sstPolicy.companyName}
            onNavigate={handleSelectSection}
            onAddEvaluation={handleAddPsychosocialEvaluation}
            onDeleteEvaluation={handleDeletePsychosocialEvaluation}
            onAddAction={handleAddPsychosocialAction}
            onUpdateAction={handleUpdatePsychosocialAction}
            onDeleteAction={handleDeletePsychosocialAction}
          />
        );

      case 'plan-anual-matriz':
      case 'plan-anual-cronograma':
        return (
          <AnnualPlanView
            subView={activeSection}
            objectives={state.annualPlanObjectives}
            activities={state.annualPlanActivities}
            orgRoles={state.orgRoles}
            companyName={state.sstPolicy.companyName}
            nit={state.companyNormProfile.nit}
            onNavigate={handleSelectSection}
            onAddObjective={handleAddAnnualObjective}
            onDeleteObjective={handleDeleteAnnualObjective}
            onAddActivity={handleAddAnnualActivity}
            onUpdateActivity={handleUpdateAnnualActivity}
            onDeleteActivity={handleDeleteAnnualActivity}
          />
        );

      case 'diagnostico-resumen':
      case 'diagnostico-instrumento':
        return (
          <ObservationalDiagnosisView
            subView={activeSection}
            metadata={state.observationalMetadata}
            chapters={OBSERVATIONAL_CHAPTERS}
            blocks={OBSERVATIONAL_BLOCKS}
            criteria={state.observationalCriteria}
            onNavigate={handleSelectSection}
            onUpdateMetadata={handleUpdateObservationalMetadata}
            onUpdateCriterion={handleUpdateObservationalCriterion}
            onPushFindingsToAnnualPlan={handlePushDiagnosisToAnnualPlan}
            onPushFindingsToGtc45={handlePushDiagnosisToGtc45}
          />
        );

      case 'sheets-sync':
      case 'sheets-visor':
        return (
          <GoogleSheetsView
            subView={activeSection}
            companyName={state.sstPolicy.companyName}
            gtc45Risks={state.gtc45Risks}
            norms={state.normograma}
            annualActivities={state.annualPlanActivities}
            psychosocialEvaluations={state.psychosocialEvaluations}
            divulgations={state.divulgations}
            inventory={state.inventory}
            observationalCriteria={state.observationalCriteria}
            onNavigate={handleSelectSection}
            onImportGtc45Risks={handleImportGtc45Risks}
            onImportNorms={handleImportNorms}
            onImportAnnualActivities={handleImportAnnualActivities}
          />
        );

      case 'resumen':
        return (
          <DashboardOverview
            gtc45Risks={state.gtc45Risks}
            sstPolicy={state.sstPolicy}
            verifications={state.verifications}
            divulgations={state.divulgations}
            normProfile={state.companyNormProfile}
            norms={state.normograma}
            psychosocialEvaluations={state.psychosocialEvaluations}
            psychosocialActions={state.psychosocialActions}
            annualPlanActivities={state.annualPlanActivities}
            observationalMetadata={state.observationalMetadata}
            observationalCriteria={state.observationalCriteria}
            tables={state.tables}
            orders={state.orders}
            reservations={state.reservations}
            inventory={state.inventory}
            cashMovements={state.cashMovements}
            currency={state.settings.currencySymbol}
            onNavigate={handleSelectSection}
            onAdvanceOrder={handleAdvanceOrder}
            onOpenNewOrder={() => {
              setOrderModalTable(undefined);
              setOrderModalOpen(true);
            }}
            onOpenNewReservation={() => setReservationModalOpen(true)}
          />
        );

      case 'carta-brasa':
      case 'carta-entradas':
      case 'carta-bebidas':
      case 'carta-combos': {
        const categoryMap: Record<
          'carta-brasa' | 'carta-entradas' | 'carta-bebidas' | 'carta-combos',
          MenuCategory
        > = {
          'carta-brasa': MenuCategory.BRASA,
          'carta-entradas': MenuCategory.ENTRADAS,
          'carta-bebidas': MenuCategory.BEBIDAS,
          'carta-combos': MenuCategory.COMBOS,
        };
        return (
          <MenuModuleView
            activeCategory={categoryMap[activeSection]}
            items={state.menuItems}
            currency={state.settings.currencySymbol}
            onSelectCategory={(cat) => handleSelectSection(mapCategoryToSection(cat))}
            onToggleAvailability={handleToggleDishAvailability}
            onUpdatePrice={handleUpdateDishPrice}
            onDeleteItem={handleDeleteDish}
            onOpenNewDish={(cat) => {
              setDishModalCategory(cat);
              setDishModalOpen(true);
            }}
          />
        );
      }

      case 'salon-mesas':
      case 'salon-comandas':
      case 'salon-reservas':
        return (
          <SalonPedidosView
            subView={activeSection}
            tables={state.tables}
            orders={state.orders}
            reservations={state.reservations}
            currency={state.settings.currencySymbol}
            onChangeTableStatus={handleChangeTableStatus}
            onSettleTable={handleSettleTable}
            onAdvanceOrder={handleAdvanceOrder}
            onOpenNewOrderForTable={(tableNum) => {
              setOrderModalTable(tableNum);
              setOrderModalOpen(true);
            }}
            onUpdateReservationStatus={handleUpdateReservationStatus}
            onOpenNewReservation={() => setReservationModalOpen(true)}
          />
        );

      case 'inventario-stock':
      case 'inventario-proveedores':
        return (
          <InventarioView
            subView={activeSection}
            inventory={state.inventory}
            suppliers={state.suppliers}
            currency={state.settings.currencySymbol}
            onAdjustStock={handleAdjustStock}
            onAddInventoryItem={handleAddInventoryItem}
            onRegisterSupplierOrder={handleRegisterSupplierOrder}
            onAddSupplier={handleAddSupplier}
          />
        );

      case 'caja-movimientos':
      case 'caja-reportes':
        return (
          <CajaReportesView
            subView={activeSection}
            movements={state.cashMovements}
            menuItems={state.menuItems}
            currency={state.settings.currencySymbol}
            onAddMovement={handleAddCashMovement}
          />
        );

      case 'admin-datos':
      case 'admin-personal':
        return (
          <ConfiguracionView
            subView={activeSection}
            settings={state.settings}
            staff={state.staff}
            onSaveSettings={handleSaveSettings}
            onToggleStaffActive={handleToggleStaffActive}
            onToggleStaffShift={handleToggleStaffShift}
            onAddStaff={handleAddStaff}
            onResetAllData={handleResetAllData}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex bg-zinc-100 text-zinc-900">
      <VerticalSidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        expandedModules={expandedModules}
        onToggleModule={handleToggleModule}
        onExpandAll={handleExpandAll}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        counts={counts}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenNewOrder={() => {
            setOrderModalTable(undefined);
            setOrderModalOpen(true);
          }}
          onOpenNewReservation={() => setReservationModalOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderMainContent()}
        </main>
      </div>

      {/* Modals */}
      <NewOrderModal
        key={`order-${orderModalOpen}-${orderModalTable ?? 'none'}`}
        isOpen={orderModalOpen}
        defaultTableNumber={orderModalTable}
        tables={state.tables}
        menuItems={state.menuItems}
        currency={state.settings.currencySymbol}
        onClose={() => setOrderModalOpen(false)}
        onCreateOrder={handleCreateOrder}
      />

      <NewDishModal
        key={`dish-${dishModalOpen}-${dishModalCategory}`}
        isOpen={dishModalOpen}
        defaultCategory={dishModalCategory}
        currency={state.settings.currencySymbol}
        onClose={() => setDishModalOpen(false)}
        onCreateDish={handleCreateDish}
      />

      <NewReservationModal
        isOpen={reservationModalOpen}
        onClose={() => setReservationModalOpen(false)}
        onCreateReservation={handleCreateReservation}
      />
    </div>
  );
}

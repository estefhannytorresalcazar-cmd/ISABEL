export type NavSectionId =
  | 'resumen'
  | 'gtc45-matriz'
  | 'gtc45-evaluacion'
  | 'sst-planear'
  | 'sst-politica'
  | 'sst-organigrama'
  | 'sst-verificar'
  | 'sst-actuar'
  | 'normograma-matriz'
  | 'normograma-catalogo'
  | 'psico-evaluaciones'
  | 'psico-intervencion'
  | 'plan-anual-matriz'
  | 'plan-anual-cronograma'
  | 'diagnostico-resumen'
  | 'diagnostico-instrumento'
  | 'sheets-sync'
  | 'sheets-visor'
  | 'carta-brasa'
  | 'carta-entradas'
  | 'carta-bebidas'
  | 'carta-combos'
  | 'salon-mesas'
  | 'salon-comandas'
  | 'salon-reservas'
  | 'inventario-stock'
  | 'inventario-proveedores'
  | 'caja-movimientos'
  | 'caja-reportes'
  | 'admin-datos'
  | 'admin-personal';

export enum MenuCategory {
  BRASA = 'Platos a la Brasa',
  ENTRADAS = 'Entradas y Piqueos',
  BEBIDAS = 'Bebidas y Coctelería',
  COMBOS = 'Combos y Promociones',
}

export enum TableStatus {
  LIBRE = 'Libre',
  OCUPADA = 'Ocupada',
  RESERVADA = 'Reservada',
  CUENTA = 'Por Pagar',
}

export enum OrderStatus {
  PREPARACION = 'En Parrilla',
  LISTO = 'Listo para Servir',
  ENTREGADO = 'Entregado',
}

export enum ReservationStatus {
  PENDIENTE = 'Pendiente',
  CONFIRMADA = 'Confirmada',
  SENTADA = 'En Mesa',
  CANCELADA = 'Cancelada',
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  price: number;
  prepMinutes: number;
  available: boolean;
  featured?: boolean;
  soldToday: number;
}

export interface DiningTable {
  id: string;
  number: number;
  zone: 'Salón Principal' | 'Terraza' | 'Barra';
  capacity: number;
  status: TableStatus;
  currentGuestCount?: number;
  waiter?: string;
  currentTotal: number;
  openedAt?: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}

export interface KitchenOrder {
  id: string;
  code: string;
  tableNumber: number;
  waiter: string;
  createdAt: string;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
}

export interface Reservation {
  id: string;
  customerName: string;
  phone: string;
  guests: number;
  date: string;
  time: string;
  zone: 'Salón Principal' | 'Terraza' | 'Barra';
  status: ReservationStatus;
  notes?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Carnes y Parrilla' | 'Verduras y Guarniciones' | 'Barra y Licores' | 'Carbón e Insumos';
  unit: string;
  stock: number;
  minStock: number;
  unitCost: number;
  lastUpdated: string;
}

export interface Supplier {
  id: string;
  name: string;
  specialty: string;
  contactPerson: string;
  phone: string;
  email: string;
  deliveryDays: string;
  lastOrderDate: string;
}

export interface CashMovement {
  id: string;
  time: string;
  type: 'Ingreso' | 'Egreso';
  concept: string;
  method: 'Efectivo' | 'Tarjeta' | 'Transferencia';
  amount: number;
  responsible: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'Parrillero' | 'Mesero' | 'Bartender' | 'Cajero' | 'Cocina';
  shift: 'Mañana (11:00 - 18:00)' | 'Noche (18:00 - 01:00)';
  active: boolean;
  phone: string;
}

export interface GastrobarSettings {
  name: string;
  address: string;
  phone: string;
  schedule: string;
  capacity: number;
  taxRate: number;
  currencySymbol: string;
}

export enum Gtc45Classification {
  FISICO = 'Físico',
  QUIMICO = 'Químico',
  BIOLOGICO = 'Biológico',
  BIOMECANICO = 'Biomecánico',
  PSICOSOCIAL = 'Psicosocial',
  SEGURIDAD_MECANICO = 'Condiciones de Seguridad · Mecánico',
  SEGURIDAD_LOCATIVO = 'Condiciones de Seguridad · Locativo',
  SEGURIDAD_ELECTRICO = 'Condiciones de Seguridad · Eléctrico',
  SEGURIDAD_TECNOLOGICO = 'Condiciones de Seguridad · Tecnológico',
  FENOMENOS_NATURALES = 'Fenómenos Naturales',
}

export type Gtc45NdValue = 10 | 6 | 2 | 0;
export type Gtc45NeValue = 4 | 3 | 2 | 1;
export type Gtc45NcValue = 100 | 60 | 25 | 10;

export type Gtc45RiskLevel = 'I' | 'II' | 'III' | 'IV';

export interface Gtc45RiskEntry {
  id: string;
  process: string;
  zone: string;
  activity: string;
  task: string;
  routine: boolean;
  hazardDescription: string;
  classification: Gtc45Classification;
  possibleEffects: string;
  controlSource: string;
  controlMedium: string;
  controlIndividual: string;
  nd: Gtc45NdValue;
  ne: Gtc45NeValue;
  nc: Gtc45NcValue;
  exposedCount: number;
  worstConsequence: string;
  legalRequirement: boolean;
  elimination: string;
  substitution: string;
  engineeringControls: string;
  adminControls: string;
  epp: string;
}

export interface StakeholderEntry {
  id: string;
  stakeholder: string;
  category: 'Interna' | 'Externa';
  influenceLevel: 'Alto' | 'Medio' | 'Bajo';
  needs: string;
  expectations: string;
  sstRequirement: string;
  communicationChannel: string;
}

export interface SstPolicyConfig {
  companyName: string;
  nit: string;
  activity: string;
  gerenteName: string;
  issueDate: string;
  validUntil: string;
  includeLegalCommitments: {
    hazardControl: boolean;
    legalCompliance: boolean;
    continuousImprovement: boolean;
    resourceAllocation: boolean;
    workerParticipation: boolean;
  };
  customScopeNote: string;
  signedByGerente: boolean;
  autoSendOnSign: boolean;
}

export type OrgHierarchyLevel =
  | 'Nivel Directivo'
  | 'Asesoría / Staff'
  | 'Nivel Administrativo'
  | 'Supervisión y Jefaturas'
  | 'Nivel Operativo';

export interface OrgChartRole {
  id: string;
  title: string;
  hierarchyLevel: OrgHierarchyLevel;
  reportsTo: string;
  assignedPerson: string;
  workerEmail: string;
  generalFunctions: string[];
  sstResponsibilities: string[];
}

export interface DocumentVerificationItem {
  id: string;
  code: string;
  documentName: string;
  phvaPhase: 'Planear' | 'Hacer' | 'Verificar' | 'Actuar';
  responsibleRole: string;
  signedByGerente: boolean;
  validationDate: string;
  validUntil: string;
  observations: string;
}

export interface DivulgationRecord {
  id: string;
  trackingCode: string;
  workerName: string;
  workerEmail: string;
  roleId: string;
  roleTitle: string;
  documentTitle: string;
  channel: 'Correo Automático SG-SST' | 'Charla Pre-Turno' | 'Cartelera Física' | 'Inducción Presencial' | 'WhatsApp / Digital';
  sentDate: string;
  sentAt: string;
  emailOpened: boolean;
  emailOpenedAt?: string;
  policyOpened: boolean;
  policyOpenedAt?: string;
  responsibilitiesOpened: boolean;
  responsibilitiesOpenedAt?: string;
  acknowledged: boolean;
  acknowledgedDate?: string;
  comprehensionScore?: string;
}

export interface TraceAuditEvent {
  id: string;
  timestamp: string;
  trackingCode: string;
  workerName: string;
  workerEmail: string;
  roleTitle: string;
  eventType:
    | 'ENVÍO AUTOMÁTICO'
    | 'CORREO ABIERTO'
    | 'POLÍTICA SST ABIERTA'
    | 'RESPONSABILIDADES ABIERTAS'
    | 'LECTURA CONFIRMADA';
  detail: string;
}

export type CompanySector =
  | 'Gastrobar, Restaurantes y Alimentos'
  | 'Comercio y Retail'
  | 'Construcción e Ingeniería'
  | 'Manufactura e Industria'
  | 'Servicios, Tecnología y Oficinas'
  | 'Transporte y Logística'
  | 'Salud y Bienestar'
  | 'Transversal (Toda Empresa)';

export type NormType = 'Ley' | 'Decreto' | 'Resolución' | 'Norma Técnica' | 'Código / Ordenanza';

export type NormComplianceStatus = 'Cumple' | 'En Proceso' | 'No Cumple';

export interface CompanyNormProfile {
  razonSocial: string;
  nit: string;
  sector: CompanySector;
  ciiuCode: string;
  workerCount: number;
  riskLevel: 'I' | 'II' | 'III' | 'IV' | 'V';
}

export interface NormogramaEntry {
  id: string;
  normType: NormType;
  normNumber: string;
  year: string;
  issuingEntity: string;
  title: string;
  applicableArticles: string;
  sector: CompanySector;
  validityStatus: 'Vigente' | 'Actualizada' | 'Derogada';
  obligationSummary: string;
  evidenceRequired: string;
  responsible: string;
  complianceStatus: NormComplianceStatus;
  lastReviewDate: string;
}

export type PsychosocialRiskLevel =
  | 'Sin riesgo'
  | 'Riesgo bajo'
  | 'Riesgo medio'
  | 'Riesgo alto'
  | 'Riesgo muy alto';

export type PsychosocialFormType =
  | 'Forma A (Jefes / Profesionales)'
  | 'Forma B (Auxiliares / Operativos)';

export interface PsychosocialDomainScores {
  leadershipScore: number;
  leadershipLevel: PsychosocialRiskLevel;
  controlScore: number;
  controlLevel: PsychosocialRiskLevel;
  demandsScore: number;
  demandsLevel: PsychosocialRiskLevel;
  rewardsScore: number;
  rewardsLevel: PsychosocialRiskLevel;
}

export interface PsychosocialEvaluation {
  id: string;
  recordCode: string;
  workerName: string;
  documentId: string;
  roleTitle: string;
  area: string;
  formType: PsychosocialFormType;
  evaluationDate: string;
  nextEvaluationDate: string;
  psychologistName: string;
  psychologistLicense: string;
  intralaboralScore: number;
  intralaboralLevel: PsychosocialRiskLevel;
  extralaboralScore: number;
  extralaboralLevel: PsychosocialRiskLevel;
  generalScore: number;
  generalLevel: PsychosocialRiskLevel;
  stressScore: number;
  stressLevel: PsychosocialRiskLevel;
  domainScores: PsychosocialDomainScores;
  priorityDimensions: string[];
  requiresSve: boolean;
  observations: string;
}

export type PsychosocialInterventionDomain =
  | 'Liderazgo y Relaciones Sociales'
  | 'Control sobre el Trabajo'
  | 'Demandas del Trabajo'
  | 'Recompensas'
  | 'Factores Extralaborales'
  | 'Manejo del Estrés';

export type PsychosocialInterventionType =
  | 'Prevención Primaria'
  | 'Intervención Secundaria'
  | 'Vigilancia Epidemiológica (SVE)';

export type PsychosocialInterventionStatus =
  | 'Pendiente'
  | 'En Ejecución'
  | 'Cerrada / Eficaz';

export interface PsychosocialInterventionAction {
  id: string;
  code: string;
  title: string;
  targetDomain: PsychosocialInterventionDomain;
  interventionType: PsychosocialInterventionType;
  targetRiskLevel: PsychosocialRiskLevel;
  linkedEvaluationIds: string[];
  description: string;
  responsible: string;
  startDate: string;
  dueDate: string;
  progressPercent: number;
  status: PsychosocialInterventionStatus;
  participantsCount: number;
  followUpNotes: string;
  lastFollowUpDate: string;
}

export interface AnnualPlanObjective {
  id: string;
  year: number;
  code: string;
  objective: string;
  goal: string;
  indicatorName: string;
  targetPercent: number;
}

export type AnnualPlanEvidenceType =
  | 'Acta / Lista de Asistencia'
  | 'Registro Fotográfico'
  | 'Informe Técnico'
  | 'Certificado / Factura'
  | 'Documento Firmado';

export interface AnnualPlanEvidence {
  id: string;
  title: string;
  evidenceType: AnnualPlanEvidenceType;
  referenceCode: string;
  registeredDate: string;
  fileName?: string;
  notes: string;
}

export type AnnualPlanActivityStatus =
  | 'Programada'
  | 'En Ejecución'
  | 'Ejecutada'
  | 'Atrasada';

export interface AnnualPlanActivity {
  id: string;
  year: number;
  code: string;
  objectiveId: string;
  phvaPhase: 'Planear' | 'Hacer' | 'Verificar' | 'Actuar';
  activityName: string;
  goalTarget: string;
  responsible: string;
  resources: string;
  budgetAssigned: number;
  budgetExecuted: number;
  scheduledMonths: number[];
  executedMonths: number[];
  plannedDate: string;
  executionDate?: string;
  progressPercent: number;
  status: AnnualPlanActivityStatus;
  evidences: AnnualPlanEvidence[];
  observations: string;
}

export type ObservationalScore = 1 | 2 | 3 | 4 | 'NA';

export type ObservationalCategory =
  | 'ADECUADO'
  | 'ACEPTABLE'
  | 'DEFICIENTE'
  | 'CRÍTICO'
  | 'Sin calificar';

export interface ObservationalMetadata {
  institutionHeader: string;
  centerName: string;
  programName: string;
  companyName: string;
  responsible: string;
  inspectionDate: string;
  scope: string;
  economicActivityAndArl: string;
  workersSummary: string;
  sitesAndShifts: string;
}

export interface ObservationalBlockDef {
  id: string;
  chapterId: number;
  title: string;
}

export interface ObservationalChapterDef {
  id: number;
  title: string;
}

export interface ObservationalCriterion {
  id: string;
  chapterId: number;
  blockId: string;
  criterion: string;
  howToObserve: string;
  score: ObservationalScore;
  observations: string;
  isCriticalFlag: boolean;
}



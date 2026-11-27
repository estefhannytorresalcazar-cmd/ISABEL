import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  FolderSearch,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  AnnualPlanActivity,
  DivulgationRecord,
  Gtc45Classification,
  Gtc45RiskEntry,
  InventoryItem,
  NavSectionId,
  NormogramaEntry,
  ObservationalCriterion,
  PsychosocialEvaluation,
} from '../../types/gastrobar';
import { evaluateGtc45Risk } from '../../utils/gtc45Math';
import { OBSERVATIONAL_CHAPTERS } from '../../data/observationalDiagnosisData';
import {
  clearAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from '../../services/googleWorkspaceAuth';
import {
  addSheetTab,
  appendSheetRow,
  createMasterSpreadsheet,
  deleteSpreadsheetFile,
  DriveSpreadsheetFile,
  extractSpreadsheetId,
  getSpreadsheetMetadata,
  listSpreadsheets,
  readSheetRange,
  SheetWriteTabPayload,
  SpreadsheetMetadata,
  syncTabsToSpreadsheet,
  updateSheetCell,
  WorkspaceAuthError,
} from '../../services/googleSheetsService';
import { GoogleSignInButton } from '../GoogleSignInButton';

interface GoogleSheetsViewProps {
  subView: 'sheets-sync' | 'sheets-visor';
  companyName: string;
  gtc45Risks: Gtc45RiskEntry[];
  norms: NormogramaEntry[];
  annualActivities: AnnualPlanActivity[];
  psychosocialEvaluations: PsychosocialEvaluation[];
  divulgations: DivulgationRecord[];
  inventory: InventoryItem[];
  observationalCriteria: ObservationalCriterion[];
  onNavigate: (section: NavSectionId) => void;
  onImportGtc45Risks: (rows: Omit<Gtc45RiskEntry, 'id'>[]) => void;
  onImportNorms: (rows: Omit<NormogramaEntry, 'id'>[]) => void;
  onImportAnnualActivities: (rows: Omit<AnnualPlanActivity, 'id'>[]) => void;
}

type SyncTabKey =
  | 'gtc45'
  | 'normograma'
  | 'planAnual'
  | 'psicosocial'
  | 'trazabilidad'
  | 'diagnosticoSena'
  | 'inventario';

interface PendingConfirmation {
  title: string;
  description: string;
  details: string[];
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
}

function columnIndexToLetter(colIdx: number): string {
  let temp = colIdx + 1;
  let letter = '';
  while (temp > 0) {
    const rem = (temp - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    temp = Math.floor((temp - 1) / 26);
  }
  return letter;
}

export const GoogleSheetsView: React.FC<GoogleSheetsViewProps> = ({
  subView,
  companyName,
  gtc45Risks,
  norms,
  annualActivities,
  psychosocialEvaluations,
  divulgations,
  inventory,
  observationalCriteria,
  onNavigate,
  onImportGtc45Risks,
  onImportNorms,
  onImportAnnualActivities,
}) => {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [driveSearch, setDriveSearch] = useState('');
  const [loadingFiles, setLoadingFiles] = useState(false);

  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState('');
  const [manualUrlOrId, setManualUrlOrId] = useState('');
  const [spreadsheetMeta, setSpreadsheetMeta] = useState<SpreadsheetMetadata | null>(
    null
  );
  const [selectedSheetTitle, setSelectedSheetTitle] = useState('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [loadingSheet, setLoadingSheet] = useState(false);

  // Sync / Export Config
  const [newSpreadsheetTitle, setNewSpreadsheetTitle] = useState(
    `SG-SST ${companyName} · Maestro`
  );
  const [selectedExportTabs, setSelectedExportTabs] = useState<
    Record<SyncTabKey, boolean>
  >({
    gtc45: true,
    normograma: true,
    planAnual: true,
    psicosocial: true,
    trazabilidad: true,
    diagnosticoSena: true,
    inventario: false,
  });

  // Import Config
  const [importTargetModule, setImportTargetModule] = useState<
    'gtc45' | 'normograma' | 'planAnual'
  >('gtc45');

  // Editor state for sheets-visor
  const [editingCell, setEditingCell] = useState<{
    rowIdx: number;
    colIdx: number;
    a1: string;
    oldValue: string;
    newValue: string;
  } | null>(null);
  const [newRowText, setNewRowText] = useState('');
  const [newTabTitle, setNewTabTitle] = useState('');

  // Status / Error / Confirmation Modal
  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    linkUrl?: string;
  } | null>(null);
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation | null>(null);

  const handleApiError = useCallback((err: unknown) => {
    if (err instanceof WorkspaceAuthError) {
      clearAccessToken();
      setNeedsAuth(true);
      setFeedback({ type: 'error', message: err.message });
      return;
    }
    const msg =
      err instanceof Error
        ? err.message
        : 'Error al comunicarse con Google Sheets o Google Drive.';
    setFeedback({ type: 'error', message: msg });
  }, []);

  const loadDriveSpreadsheets = useCallback(
    async (query = '') => {
      const token = await getAccessToken();
      if (!token) {
        setNeedsAuth(true);
        return;
      }
      setLoadingFiles(true);
      try {
        const files = await listSpreadsheets(token, query);
        setDriveFiles(files);
      } catch (err) {
        handleApiError(err);
      } finally {
        setLoadingFiles(false);
      }
    },
    [handleApiError]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser) => {
        setUser(signedInUser);
        setNeedsAuth(false);
      },
      () => {
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!needsAuth) {
      void loadDriveSpreadsheets(driveSearch);
    }
  }, [needsAuth, loadDriveSpreadsheets]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setFeedback(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
        setFeedback({
          type: 'success',
          message: `Conectado con Google Workspace como ${result.user.email || result.user.displayName}.`,
        });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setDriveFiles([]);
    setSpreadsheetMeta(null);
    setSheetRows([]);
    setSelectedSpreadsheetId('');
    setSelectedSheetTitle('');
    setFeedback(null);
  };

  const loadSpreadsheet = async (rawIdOrUrl: string, preferredTab?: string) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    const cleanId = extractSpreadsheetId(rawIdOrUrl);
    if (!cleanId) return;

    setLoadingSheet(true);
    setFeedback(null);
    try {
      const meta = await getSpreadsheetMetadata(token, cleanId);
      setSpreadsheetMeta(meta);
      setSelectedSpreadsheetId(meta.spreadsheetId);

      const firstTitle = meta.sheets[0]?.title ?? '';
      const tabToLoad =
        preferredTab && meta.sheets.some((s) => s.title === preferredTab)
          ? preferredTab
          : firstTitle;
      setSelectedSheetTitle(tabToLoad);

      if (tabToLoad) {
        const rows = await readSheetRange(token, meta.spreadsheetId, tabToLoad);
        setSheetRows(rows);
      } else {
        setSheetRows([]);
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingSheet(false);
    }
  };

  const handleSelectTab = async (tabTitle: string) => {
    setSelectedSheetTitle(tabTitle);
    if (!selectedSpreadsheetId || !tabTitle) return;
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setLoadingSheet(true);
    try {
      const rows = await readSheetRange(token, selectedSpreadsheetId, tabTitle);
      setSheetRows(rows);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingSheet(false);
    }
  };

  // Build live SG-SST Tab Payloads
  const exportTabPayloads = useMemo(() => {
    const map: Record<SyncTabKey, SheetWriteTabPayload> = {
      gtc45: {
        title: 'Matriz_GTC45',
        rows: [
          [
            'Zona',
            'Proceso',
            'Actividad',
            'Tarea',
            'Rutinaria',
            'Clasificación Peligro',
            'Descripción Peligro',
            'Efectos Posibles',
            'ND',
            'NE',
            'NP',
            'NC',
            'NR',
            'Nivel Riesgo',
            'Aceptabilidad',
            'Controles Admin / EPP',
          ],
          ...gtc45Risks.map((r) => {
            const ev = evaluateGtc45Risk(r.nd, r.ne, r.nc);
            return [
              r.zone,
              r.process,
              r.activity,
              r.task,
              r.routine ? 'Sí' : 'No',
              r.classification,
              r.hazardDescription,
              r.possibleEffects,
              r.nd,
              r.ne,
              ev.np,
              r.nc,
              ev.nr,
              `Nivel ${ev.level}`,
              ev.acceptability,
              [r.adminControls, r.epp].filter(Boolean).join(' · '),
            ];
          }),
        ],
      },
      normograma: {
        title: 'Normograma_Legal',
        rows: [
          [
            'Tipo Norma',
            'Número',
            'Año',
            'Entidad Emisora',
            'Título / Temática',
            'Sector',
            'Artículo / Requisito',
            'Obligación',
            'Estado Cumplimiento',
            'Responsable',
            'Evidencia',
          ],
          ...norms.map((n) => [
            n.normType,
            n.normNumber,
            n.year,
            n.issuingEntity,
            n.title,
            n.sector,
            n.applicableArticles,
            n.obligationSummary,
            n.complianceStatus,
            n.responsible,
            n.evidenceRequired,
          ]),
        ],
      },
      planAnual: {
        title: 'Plan_Anual_Trabajo',
        rows: [
          [
            'Vigencia',
            'Código',
            'Ciclo PHVA',
            'Actividad',
            'Meta',
            'Responsable',
            'Recursos',
            'Presupuesto Asignado',
            'Presupuesto Ejecutado',
            'Fecha Planeada',
            'Fecha Ejecución',
            'Avance (%)',
            'Estado',
            'Evidencias',
          ],
          ...annualActivities.map((a) => [
            a.year,
            a.code,
            a.phvaPhase,
            a.activityName,
            a.goalTarget,
            a.responsible,
            a.resources,
            a.budgetAssigned,
            a.budgetExecuted,
            a.plannedDate,
            a.executionDate || '',
            a.progressPercent,
            a.status,
            a.evidences.length,
          ]),
        ],
      },
      psicosocial: {
        title: 'Bateria_Psicosocial',
        rows: [
          [
            'Trabajador',
            'Cargo',
            'Forma',
            'Fecha Evaluación',
            'Puntaje Intralaboral',
            'Nivel Intralaboral',
            'Puntaje Extralaboral',
            'Puntaje Estrés',
            'Puntaje Total',
            'Nivel Riesgo General',
            'Requiere SVE',
            'Evaluador',
          ],
          ...psychosocialEvaluations.map((e) => [
            e.workerName,
            e.roleTitle,
            e.formType,
            e.evaluationDate,
            e.intralaboralScore,
            e.intralaboralLevel,
            e.extralaboralScore,
            e.stressScore,
            e.generalScore,
            e.generalLevel,
            e.requiresSve ? 'Sí' : 'No',
            e.psychologistName,
          ]),
        ],
      },
      trazabilidad: {
        title: 'Trazabilidad_SST',
        rows: [
          [
            'Código Trazabilidad',
            'Trabajador',
            'Correo',
            'Cargo',
            'Fecha Envío',
            'Correo Abierto',
            'Política Abierta',
            'Responsabilidades Abiertas',
            'Lectura Confirmada',
            'Fecha Confirmación',
          ],
          ...divulgations.map((d) => [
            d.trackingCode,
            d.workerName,
            d.workerEmail,
            d.roleTitle,
            d.sentAt,
            d.emailOpened ? 'Sí' : 'No',
            d.policyOpened ? 'Sí' : 'No',
            d.responsibilitiesOpened ? 'Sí' : 'No',
            d.acknowledged ? 'Sí' : 'No',
            d.acknowledgedDate || '',
          ]),
        ],
      },
      diagnosticoSena: {
        title: 'Diagnostico_Observacional_SENA',
        rows: [
          [
            '#',
            'Capítulo',
            'Bloque',
            'Criterio',
            '¿Cómo observarlo?',
            'Calificación',
            '¿Crítico?',
            'Observaciones',
          ],
          ...observationalCriteria.map((c) => {
            const ch = OBSERVATIONAL_CHAPTERS.find((x) => x.id === c.chapterId);
            return [
              c.id,
              ch?.title ?? `Cap. ${c.chapterId}`,
              c.blockId,
              c.criterion,
              c.howToObserve,
              c.score,
              c.isCriticalFlag ? 'Sí' : 'No',
              c.observations,
            ];
          }),
        ],
      },
      inventario: {
        title: 'Inventario_Insumos',
        rows: [
          [
            'Insumo',
            'Categoría',
            'Stock Actual',
            'Unidad',
            'Stock Mínimo',
            'Costo Unitario',
            'Última Actualización',
          ],
          ...inventory.map((i) => [
            i.name,
            i.category,
            i.stock,
            i.unit,
            i.minStock,
            i.unitCost,
            i.lastUpdated,
          ]),
        ],
      },
    };
    return map;
  }, [
    gtc45Risks,
    norms,
    annualActivities,
    psychosocialEvaluations,
    divulgations,
    observationalCriteria,
    inventory,
  ]);

  const activeExportPayloads = useMemo(() => {
    return (Object.keys(selectedExportTabs) as SyncTabKey[])
      .filter((k) => selectedExportTabs[k])
      .map((k) => exportTabPayloads[k]);
  }, [selectedExportTabs, exportTabPayloads]);

  // Confirmation-wrapped Mutating Actions
  const requestCreateMasterSpreadsheet = () => {
    if (activeExportPayloads.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Selecciona al menos una pestaña para crear el libro en Google Sheets.',
      });
      return;
    }
    const cleanTitle = newSpreadsheetTitle.trim() || `SG-SST ${companyName}`;
    setPendingConfirmation({
      title: 'Crear nuevo libro en Google Sheets',
      description: `Se creará la hoja de cálculo "${cleanTitle}" en tu Google Drive con las siguientes pestañas y registros:`,
      details: activeExportPayloads.map(
        (t) => `• ${t.title}: ${Math.max(0, t.rows.length - 1)} filas de datos`
      ),
      confirmLabel: 'Crear y Exportar',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        const meta = await createMasterSpreadsheet(
          token,
          cleanTitle,
          activeExportPayloads
        );
        setSpreadsheetMeta(meta);
        setSelectedSpreadsheetId(meta.spreadsheetId);
        setSelectedSheetTitle(meta.sheets[0]?.title ?? '');
        if (meta.sheets[0]?.title) {
          const rows = await readSheetRange(
            token,
            meta.spreadsheetId,
            meta.sheets[0].title
          );
          setSheetRows(rows);
        }
        await loadDriveSpreadsheets(driveSearch);
        setFeedback({
          type: 'success',
          message: `Libro "${meta.title}" creado y sincronizado con ${activeExportPayloads.length} pestañas.`,
          linkUrl: meta.spreadsheetUrl,
        });
      },
    });
  };

  const requestSyncExistingSpreadsheet = () => {
    if (!selectedSpreadsheetId) {
      setFeedback({
        type: 'error',
        message: 'Primero selecciona o carga un libro existente de Google Sheets.',
      });
      return;
    }
    if (activeExportPayloads.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Selecciona al menos una pestaña para sincronizar.',
      });
      return;
    }

    const targetName = spreadsheetMeta?.title || selectedSpreadsheetId;
    setPendingConfirmation({
      title: 'Sobrescribir pestañas en Google Sheets',
      description: `Esta acción limpiará y sobrescribirá el contenido de las pestañas seleccionadas dentro de "${targetName}" (si alguna pestaña no existe, se creará automáticamente):`,
      details: activeExportPayloads.map(
        (t) => `• ${t.title} → ${Math.max(0, t.rows.length - 1)} filas`
      ),
      confirmLabel: 'Confirmar Sobrescritura',
      destructive: true,
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        const updatedMeta = await syncTabsToSpreadsheet(
          token,
          selectedSpreadsheetId,
          activeExportPayloads
        );
        setSpreadsheetMeta(updatedMeta);
        const tabToRead =
          selectedSheetTitle || updatedMeta.sheets[0]?.title || '';
        if (tabToRead) {
          const rows = await readSheetRange(
            token,
            updatedMeta.spreadsheetId,
            tabToRead
          );
          setSheetRows(rows);
        }
        setFeedback({
          type: 'success',
          message: `Se actualizaron ${activeExportPayloads.length} pestañas en "${updatedMeta.title}".`,
          linkUrl: updatedMeta.spreadsheetUrl,
        });
      },
    });
  };

  const requestSaveCellEdit = () => {
    if (!editingCell || !selectedSpreadsheetId || !selectedSheetTitle) return;
    const { a1, oldValue, newValue } = editingCell;
    setPendingConfirmation({
      title: `Actualizar celda ${a1}`,
      description: `Se modificará la celda ${a1} de la pestaña "${selectedSheetTitle}" en "${spreadsheetMeta?.title || selectedSpreadsheetId}".`,
      details: [
        `Valor anterior: "${oldValue || '(vacío)'}"`,
        `Nuevo valor: "${newValue || '(vacío)'}"`,
      ],
      confirmLabel: 'Guardar Cambio',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        await updateSheetCell(
          token,
          selectedSpreadsheetId,
          selectedSheetTitle,
          a1,
          newValue
        );
        setEditingCell(null);
        const rows = await readSheetRange(
          token,
          selectedSpreadsheetId,
          selectedSheetTitle
        );
        setSheetRows(rows);
        setFeedback({
          type: 'success',
          message: `Celda ${a1} actualizada en "${selectedSheetTitle}".`,
        });
      },
    });
  };

  const requestAppendRow = () => {
    if (!selectedSpreadsheetId || !selectedSheetTitle) return;
    const values = newRowText
      .split(',')
      .map((s) => s.trim());
    if (values.length === 0 || (values.length === 1 && values[0] === '')) {
      setFeedback({
        type: 'error',
        message: 'Ingresa al menos un valor separado por comas para agregar la fila.',
      });
      return;
    }

    setPendingConfirmation({
      title: `Agregar nueva fila a "${selectedSheetTitle}"`,
      description: `Se añadirá una nueva fila al final de la pestaña "${selectedSheetTitle}" en "${spreadsheetMeta?.title || selectedSpreadsheetId}".`,
      details: [`Columnas (${values.length}): ${values.join(' | ')}`],
      confirmLabel: 'Agregar Fila',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        await appendSheetRow(
          token,
          selectedSpreadsheetId,
          selectedSheetTitle,
          values
        );
        setNewRowText('');
        const rows = await readSheetRange(
          token,
          selectedSpreadsheetId,
          selectedSheetTitle
        );
        setSheetRows(rows);
        setFeedback({
          type: 'success',
          message: `Nueva fila agregada en "${selectedSheetTitle}".`,
        });
      },
    });
  };

  const requestAddTab = () => {
    if (!selectedSpreadsheetId || !newTabTitle.trim()) return;
    const cleanTab = newTabTitle.trim();
    setPendingConfirmation({
      title: 'Crear nueva pestaña en Google Sheets',
      description: `Se añadirá la pestaña "${cleanTab}" al libro "${spreadsheetMeta?.title || selectedSpreadsheetId}".`,
      details: [`Nueva pestaña: ${cleanTab}`],
      confirmLabel: 'Crear Pestaña',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        await addSheetTab(token, selectedSpreadsheetId, cleanTab);
        setNewTabTitle('');
        await loadSpreadsheet(selectedSpreadsheetId, cleanTab);
        setFeedback({
          type: 'success',
          message: `Pestaña "${cleanTab}" creada correctamente.`,
        });
      },
    });
  };

  const requestDeleteDriveFile = (file: DriveSpreadsheetFile) => {
    setPendingConfirmation({
      title: 'Eliminar archivo de Google Drive',
      description: `¿Confirmas que deseas eliminar permanentemente la hoja de cálculo "${file.name}" de tu Google Drive?`,
      details: [
        `Archivo: ${file.name}`,
        `ID: ${file.id}`,
        'Esta acción eliminará el archivo de Google Drive.',
      ],
      confirmLabel: 'Eliminar Archivo',
      destructive: true,
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        await deleteSpreadsheetFile(token, file.id);
        if (selectedSpreadsheetId === file.id) {
          setSelectedSpreadsheetId('');
          setSpreadsheetMeta(null);
          setSelectedSheetTitle('');
          setSheetRows([]);
        }
        await loadDriveSpreadsheets(driveSearch);
        setFeedback({
          type: 'success',
          message: `Archivo "${file.name}" eliminado de Google Drive.`,
        });
      },
    });
  };

  const handleConfirmExecute = async () => {
    if (!pendingConfirmation) return;
    setBusyAction(true);
    try {
      await pendingConfirmation.onConfirm();
      setPendingConfirmation(null);
    } catch (err) {
      setPendingConfirmation(null);
      handleApiError(err);
    } finally {
      setBusyAction(false);
    }
  };

  const handleImportFromLoadedSheet = () => {
    if (sheetRows.length < 2) {
      setFeedback({
        type: 'error',
        message: 'La pestaña seleccionada no tiene filas de datos para importar (se requiere encabezado + mínimo 1 fila).',
      });
      return;
    }

    const dataRows = sheetRows.slice(1).filter((r) => r.some((cell) => cell.trim() !== ''));
    if (dataRows.length === 0) {
      setFeedback({
        type: 'error',
        message: 'No se encontraron filas con información después de la fila de encabezados.',
      });
      return;
    }

    if (importTargetModule === 'gtc45') {
      const validClassifications = Object.values(Gtc45Classification);
      const parsed: Omit<Gtc45RiskEntry, 'id'>[] = dataRows.map((row) => {
        const ndNum = Number(row[8]);
        const neNum = Number(row[9]);
        const ncNum = Number(row[11]);
        const rawClass = row[5] as Gtc45Classification;
        const classification = validClassifications.includes(rawClass)
          ? rawClass
          : Gtc45Classification.SEGURIDAD_LOCATIVO;

        return {
          zone: row[0] || 'Cocina y Parrilla',
          process: row[1] || 'Operación Gastrobar',
          activity: row[2] || 'Actividad importada',
          task: row[3] || row[2] || 'Tarea operativa',
          routine: (row[4] || '').toLowerCase() !== 'no',
          classification,
          hazardDescription:
            row[6] || row[2] || 'Peligro importado desde Google Sheets',
          possibleEffects: row[7] || 'Lesión o afectación laboral',
          controlSource: 'Control en fuente por definir',
          controlMedium: 'Control en medio por definir',
          controlIndividual: 'EPP estándar del cargo',
          nd: ([0, 2, 6, 10].includes(ndNum) ? ndNum : 2) as Gtc45RiskEntry['nd'],
          ne: ([1, 2, 3, 4].includes(neNum) ? neNum : 3) as Gtc45RiskEntry['ne'],
          nc: ([10, 25, 60, 100].includes(ncNum) ? ncNum : 25) as Gtc45RiskEntry['nc'],
          exposedCount: 3,
          worstConsequence: row[7] || 'Incapacidad temporal',
          legalRequirement: true,
          elimination: 'Evaluar viabilidad técnica',
          substitution: 'No aplica en esta fase',
          engineeringControls: 'Inspección de área y mantenimiento preventivo',
          adminControls: row[15] || 'Seguimiento e intervención preventiva',
          epp: 'Dotación y EPP según matriz de cargo',
        };
      });
      onImportGtc45Risks(parsed);
      setFeedback({
        type: 'success',
        message: `Se importaron ${parsed.length} registros a la Matriz GTC 45 desde "${selectedSheetTitle}".`,
      });
      return;
    }

    if (importTargetModule === 'normograma') {
      const parsed: Omit<NormogramaEntry, 'id'>[] = dataRows.map((row) => {
        const st = row[8];
        const status: NormogramaEntry['complianceStatus'] =
          st === 'Cumple' || st === 'En Proceso' || st === 'No Cumple'
            ? st
            : 'En Proceso';
        return {
          normType: (row[0] as NormogramaEntry['normType']) || 'Resolución',
          normNumber: row[1] || 'S/N',
          year: String(row[2] || '2026'),
          issuingEntity: row[3] || 'Ministerio del Trabajo',
          title: row[4] || 'Seguridad y Salud en el Trabajo',
          sector: (row[5] as NormogramaEntry['sector']) || 'Transversal (Toda Empresa)',
          applicableArticles: row[6] || 'Articulado general',
          validityStatus: 'Vigente',
          obligationSummary: row[7] || 'Requisito importado desde Google Sheets',
          complianceStatus: status,
          responsible: row[9] || 'Administrador / SST',
          evidenceRequired: row[10] || 'Soporte documental vigente',
          lastReviewDate: new Date().toISOString().slice(0, 10),
        };
      });
      onImportNorms(parsed);
      setFeedback({
        type: 'success',
        message: `Se importaron ${parsed.length} normas al Normograma Legal desde "${selectedSheetTitle}".`,
      });
      return;
    }

    const parsedActivities: Omit<AnnualPlanActivity, 'id'>[] = dataRows.map((row, idx) => {
      const phvaRaw = row[2];
      const phvaPhase: AnnualPlanActivity['phvaPhase'] =
        phvaRaw === 'Planear' ||
        phvaRaw === 'Hacer' ||
        phvaRaw === 'Verificar' ||
        phvaRaw === 'Actuar'
          ? phvaRaw
          : 'Hacer';
      const statusRaw = row[12];
      const status: AnnualPlanActivity['status'] =
        statusRaw === 'Programada' ||
        statusRaw === 'En Ejecución' ||
        statusRaw === 'Ejecutada' ||
        statusRaw === 'Atrasada'
          ? statusRaw
          : 'Programada';

      return {
        year: Number(row[0]) || 2026,
        code: row[1] || `PAT-IMP-${idx + 1}`,
        objectiveId: 'obj-2026-1',
        phvaPhase,
        activityName: row[3] || 'Actividad importada desde Sheets',
        goalTarget: row[4] || 'Cumplimiento al 100%',
        responsible: row[5] || 'Administrador',
        resources: row[6] || 'Humanos y técnicos',
        budgetAssigned: Number(row[7]) || 0,
        budgetExecuted: Number(row[8]) || 0,
        scheduledMonths: [3, 6, 9, 12],
        executedMonths: status === 'Ejecutada' ? [3, 6, 9, 12] : [],
        plannedDate: row[9] || '2026-12-15',
        executionDate: row[10] || undefined,
        progressPercent: Math.min(100, Math.max(0, Number(row[11]) || 0)),
        status,
        evidences: [],
        observations: 'Importado desde Google Sheets',
      };
    });
    onImportAnnualActivities(parsedActivities);
    setFeedback({
      type: 'success',
      message: `Se importaron ${parsedActivities.length} actividades al Plan Anual de Trabajo desde "${selectedSheetTitle}".`,
    });
  };

  const toggleExportTab = (key: SyncTabKey) => {
    setSelectedExportTabs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Authentication Card */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-orange-700">
              <FileSpreadsheet className="h-4 w-4" />
              <span>Google Sheets & Google Drive</span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-500 font-medium">{companyName}</span>
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-zinc-900">
              {subView === 'sheets-sync'
                ? 'Sincronización SG-SST con Google Sheets'
                : 'Explorador de Google Drive y Editor de Hojas'}
            </h2>
            <p className="mt-1 text-sm text-zinc-600 max-w-2xl">
              Conecta tu cuenta de Google para exportar matrices SG-SST a Google Sheets, importar registros desde hojas existentes y editar pestañas en línea con confirmación explícita antes de cada cambio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('sheets-sync')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                subView === 'sheets-sync'
                  ? 'bg-orange-600 text-white'
                  : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              Sincronización SG-SST
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sheets-visor')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                subView === 'sheets-visor'
                  ? 'bg-orange-600 text-white'
                  : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              Explorador y Editor
            </button>
          </div>
        </div>

        {/* Auth Status Bar */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          {needsAuth ? (
            <>
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-zinc-900">
                  Conecta tu cuenta de Google para acceder a Google Sheets
                </div>
                <div className="text-xs text-zinc-600">
                  El acceso se solicita en memoria durante tu sesión activa y nunca escribe datos sin tu confirmación previa.
                </div>
              </div>
              <div className="shrink-0">
                <GoogleSignInButton
                  onClick={handleLogin}
                  disabled={isLoggingIn}
                  label={isLoggingIn ? 'Conectando...' : 'Sign in with Google'}
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-zinc-900 truncate">
                    Sesión activa · {user?.displayName || 'Cuenta Google'}
                  </div>
                  <div className="text-xs text-zinc-600 font-mono truncate">
                    {user?.email || 'Autenticado con Google Workspace'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void loadDriveSpreadsheets(driveSearch)}
                  disabled={loadingFiles}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
                  <span>Actualizar Drive</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Desconectar</span>
                </button>
              </div>
            </>
          )}
        </div>

        {feedback && (
          <div
            className={`mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-red-700 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {feedback.linkUrl && (
                <a
                  href={feedback.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-orange-700 hover:underline"
                >
                  <span>Abrir en Google Sheets</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Cerrar notificación"
                className="text-zinc-500 hover:text-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {!needsAuth && (
        <>
          {/* Shared Drive Selector Strip */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  1. Seleccionar o Cargar Hoja de Cálculo de Google Drive
                </h3>
                <p className="text-xs text-zinc-500">
                  Elige un archivo reciente de tu Drive o pega el enlace / ID de cualquier Google Sheet al que tengas acceso.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="text"
                    value={driveSearch}
                    onChange={(e) => setDriveSearch(e.target.value)}
                    placeholder="Buscar hoja en Drive..."
                    className="rounded-lg border border-zinc-300 bg-white pl-8 pr-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void loadDriveSpreadsheets(driveSearch)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  <FolderSearch className="h-3.5 w-3.5 text-orange-600" />
                  <span>Buscar</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Hojas de cálculo en Google Drive ({driveFiles.length})
                </label>
                <div className="max-h-56 overflow-y-auto rounded-xl border border-zinc-200 divide-y divide-zinc-100">
                  {loadingFiles ? (
                    <div className="p-4 text-xs text-zinc-500">
                      Consultando archivos en Google Drive...
                    </div>
                  ) : driveFiles.length === 0 ? (
                    <div className="p-4 text-xs text-zinc-500">
                      No se encontraron hojas de cálculo con ese filtro. Puedes crear un nuevo libro SG-SST abajo o pegar un ID/enlace.
                    </div>
                  ) : (
                    driveFiles.map((file) => {
                      const isSelected = file.id === selectedSpreadsheetId;
                      return (
                        <div
                          key={file.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs ${
                            isSelected ? 'bg-orange-50' : 'hover:bg-zinc-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => void loadSpreadsheet(file.id)}
                            className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                          >
                            <FileSpreadsheet
                              className={`h-4 w-4 shrink-0 ${
                                isSelected ? 'text-orange-600' : 'text-emerald-700'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-zinc-900 truncate">
                                {file.name}
                              </div>
                              <div className="font-mono text-[11px] text-zinc-500 truncate">
                                Modificado:{' '}
                                {file.modifiedTime
                                  ? file.modifiedTime.slice(0, 10)
                                  : 'Reciente'}
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {file.webViewLink && (
                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Abrir en Google Sheets"
                                className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {subView === 'sheets-visor' && (
                              <button
                                type="button"
                                onClick={() => requestDeleteDriveFile(file)}
                                title="Eliminar archivo de Drive"
                                className="rounded-md p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    O cargar por URL / ID de Google Sheets
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      value={manualUrlOrId}
                      onChange={(e) => setManualUrlOrId(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void loadSpreadsheet(manualUrlOrId)}
                      disabled={!manualUrlOrId.trim() || loadingSheet}
                      className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap"
                    >
                      Cargar
                    </button>
                  </div>
                </div>

                <div className="border-t border-zinc-200 pt-3">
                  <div className="text-xs font-semibold text-zinc-700">
                    Libro Activo Seleccionado
                  </div>
                  {spreadsheetMeta ? (
                    <div className="mt-1.5 space-y-1.5">
                      <div className="text-sm font-bold text-orange-700 truncate">
                        {spreadsheetMeta.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                        <span className="font-mono tabular-nums">
                          {spreadsheetMeta.sheets.length} pestañas detectadas
                        </span>
                        <span aria-hidden="true">·</span>
                        <a
                          href={spreadsheetMeta.spreadsheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline"
                        >
                          <span>Ver en Sheets</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mt-2 mb-1">
                          Pestaña activa (leída dinámicamente)
                        </label>
                        <select
                          value={selectedSheetTitle}
                          onChange={(e) => void handleSelectTab(e.target.value)}
                          className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-900 focus:border-orange-500 focus:outline-none"
                        >
                          {spreadsheetMeta.sheets.map((s) => (
                            <option key={s.sheetId} value={s.title}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-zinc-500">
                      Ningún libro cargado todavía. Selecciona uno de la lista o crea un nuevo Libro Maestro abajo.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {subView === 'sheets-sync' ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              {/* Export SG-SST to Google Sheets */}
              <section className="xl:col-span-6 rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-orange-700">
                      <ArrowUpFromLine className="h-4 w-4" />
                      <span>Exportar desde {companyName} → Google Sheets</span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-zinc-900">
                      Sincronización de Matrices y Registros SG-SST
                    </h3>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-zinc-700">
                    Pestañas a incluir en la sincronización
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(
                      [
                        {
                          key: 'gtc45',
                          label: 'Matriz_GTC45',
                          count: gtc45Risks.length,
                        },
                        {
                          key: 'normograma',
                          label: 'Normograma_Legal',
                          count: norms.length,
                        },
                        {
                          key: 'planAnual',
                          label: 'Plan_Anual_Trabajo',
                          count: annualActivities.length,
                        },
                        {
                          key: 'psicosocial',
                          label: 'Bateria_Psicosocial',
                          count: psychosocialEvaluations.length,
                        },
                        {
                          key: 'trazabilidad',
                          label: 'Trazabilidad_SST',
                          count: divulgations.length,
                        },
                        {
                          key: 'diagnosticoSena',
                          label: 'Diagnostico_SENA',
                          count: observationalCriteria.length,
                        },
                        {
                          key: 'inventario',
                          label: 'Inventario_Insumos',
                          count: inventory.length,
                        },
                      ] as const
                    ).map((item) => (
                      <label
                        key={item.key}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                          selectedExportTabs[item.key]
                            ? 'border-orange-400 bg-orange-50/70 text-zinc-900'
                            : 'border-zinc-200 bg-white text-zinc-600'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={selectedExportTabs[item.key]}
                            onChange={() => toggleExportTab(item.key)}
                            className="accent-orange-600"
                          />
                          <span className="font-mono font-semibold truncate">
                            {item.label}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-zinc-500">
                          {item.count} filas
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Option A: Create new spreadsheet */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2.5">
                  <label className="block text-xs font-bold text-zinc-900">
                    Opción A · Crear un libro nuevo en Google Sheets
                  </label>
                  <input
                    type="text"
                    value={newSpreadsheetTitle}
                    onChange={(e) => setNewSpreadsheetTitle(e.target.value)}
                    placeholder="Nombre del nuevo libro..."
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={requestCreateMasterSpreadsheet}
                    disabled={busyAction}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50"
                  >
                    <FilePlus2 className="h-4 w-4" />
                    <span>Crear Libro Maestro en Google Sheets</span>
                  </button>
                </div>

                {/* Option B: Sync to existing spreadsheet */}
                <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2.5">
                  <div className="text-xs font-bold text-zinc-900">
                    Opción B · Actualizar libro seleccionado arriba
                  </div>
                  <p className="text-xs text-zinc-500">
                    {spreadsheetMeta
                      ? `Destino: "${spreadsheetMeta.title}". Las pestañas seleccionadas serán limpiadas y actualizadas con los datos vigentes.`
                      : 'Selecciona un libro en la sección 1 para habilitar la actualización directa.'}
                  </p>
                  <button
                    type="button"
                    onClick={requestSyncExistingSpreadsheet}
                    disabled={!selectedSpreadsheetId || busyAction}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-45"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Sincronizar y Sobrescribir Libro Seleccionado</span>
                  </button>
                </div>
              </section>

              {/* Import from Google Sheets into App */}
              <section className="xl:col-span-6 rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-red-700">
                    <ArrowDownToLine className="h-4 w-4" />
                    <span>Importar desde Google Sheets → Sistema SG-SST</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-zinc-900">
                    Cargar Registros desde una Pestaña de Sheets
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    Lee los datos de la pestaña activa y agrégalos al módulo destino respetando el orden de columnas exportadas.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Módulo destino
                    </label>
                    <select
                      value={importTargetModule}
                      onChange={(e) =>
                        setImportTargetModule(
                          e.target.value as 'gtc45' | 'normograma' | 'planAnual'
                        )
                      }
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-900 focus:border-orange-500 focus:outline-none"
                    >
                      <option value="gtc45">Matriz de Riesgos GTC 45</option>
                      <option value="normograma">Normograma Legal</option>
                      <option value="planAnual">Plan Anual de Trabajo</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleImportFromLoadedSheet}
                      disabled={!spreadsheetMeta || sheetRows.length < 2}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-45"
                    >
                      <ArrowDownToLine className="h-4 w-4" />
                      <span>
                        Importar {Math.max(0, sheetRows.length - 1)} filas
                      </span>
                    </button>
                  </div>
                </div>

                {/* Live Sheet Data Preview */}
                <div className="rounded-xl border border-zinc-200 overflow-hidden">
                  <div className="flex items-center justify-between bg-zinc-50 px-3.5 py-2 border-b border-zinc-200 text-xs">
                    <span className="font-semibold text-zinc-800">
                      Vista previa: {selectedSheetTitle || 'Sin pestaña cargada'}
                    </span>
                    <span className="font-mono tabular-nums text-zinc-500">
                      {sheetRows.length} filas leídas
                    </span>
                  </div>
                  <div className="max-h-72 overflow-auto">
                    {loadingSheet ? (
                      <div className="p-6 text-center text-xs text-zinc-500">
                        Leyendo rango desde Google Sheets...
                      </div>
                    ) : sheetRows.length === 0 ? (
                      <div className="p-6 text-center text-xs text-zinc-500">
                        Selecciona un libro y una pestaña arriba para previsualizar sus datos antes de importar.
                      </div>
                    ) : (
                      <table className="min-w-full border-collapse text-xs">
                        <thead className="bg-orange-50 text-zinc-800">
                          <tr>
                            {sheetRows[0].map((header, idx) => (
                              <th
                                key={idx}
                                className="border-b border-r border-zinc-200 px-2.5 py-2 text-left font-bold whitespace-nowrap"
                              >
                                {header || columnIndexToLetter(idx)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {sheetRows.slice(1, 15).map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-zinc-50">
                              {sheetRows[0].map((_, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="border-r border-zinc-100 px-2.5 py-1.5 text-zinc-700 max-w-[200px] truncate"
                                >
                                  {row[cIdx] ?? ''}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </section>
            </div>
          ) : (
            /* sheets-visor: Interactive Sheet Viewer & Editor */
            <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-orange-700">
                    <Table2 className="h-4 w-4" />
                    <span>Editor en Vivo de Pestañas</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-zinc-900">
                    {spreadsheetMeta
                      ? `${spreadsheetMeta.title} · Pestaña: ${selectedSheetTitle}`
                      : 'Selecciona una hoja de cálculo para inspeccionar y editar'}
                  </h3>
                </div>

                {spreadsheetMeta && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newTabTitle}
                      onChange={(e) => setNewTabTitle(e.target.value)}
                      placeholder="Nombre nueva pestaña..."
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={requestAddTab}
                      disabled={!newTabTitle.trim() || busyAction}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-45"
                    >
                      <Plus className="h-3.5 w-3.5 text-orange-600" />
                      <span>Agregar Pestaña</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSelectTab(selectedSheetTitle)}
                      disabled={loadingSheet}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loadingSheet ? 'animate-spin' : ''}`} />
                      <span>Recargar</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Inline Cell Edit Bar */}
              {editingCell && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-orange-300 bg-orange-50 p-3.5">
                  <div className="text-xs font-bold text-orange-900 shrink-0 font-mono">
                    Editando {editingCell.a1}:
                  </div>
                  <input
                    type="text"
                    value={editingCell.newValue}
                    onChange={(e) =>
                      setEditingCell({ ...editingCell, newValue: e.target.value })
                    }
                    className="flex-1 rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={requestSaveCellEdit}
                      className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700"
                    >
                      Aplicar en Sheets
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCell(null)}
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {/* Grid Table */}
              <div className="rounded-xl border border-zinc-200 overflow-auto max-h-[460px]">
                {loadingSheet ? (
                  <div className="p-8 text-center text-xs text-zinc-500">
                    Cargando celdas desde Google Sheets...
                  </div>
                ) : !spreadsheetMeta ? (
                  <div className="p-8 text-center text-xs text-zinc-500">
                    Selecciona una hoja de cálculo de Google Drive en el panel superior.
                  </div>
                ) : sheetRows.length === 0 ? (
                  <div className="p-8 text-center text-xs text-zinc-500">
                    Esta pestaña está vacía. Puedes agregar la primera fila usando el formulario inferior.
                  </div>
                ) : (
                  (() => {
                    const maxCols = Math.max(
                      1,
                      ...sheetRows.map((r) => r.length)
                    );
                    return (
                      <table className="min-w-full border-collapse text-xs">
                        <thead className="sticky top-0 z-10 bg-zinc-100 text-zinc-700">
                          <tr>
                            <th className="border-b border-r border-zinc-200 px-2.5 py-2 font-mono text-[11px] text-zinc-500 w-10 text-center">
                              #
                            </th>
                            {Array.from({ length: maxCols }).map((_, cIdx) => (
                              <th
                                key={cIdx}
                                className="border-b border-r border-zinc-200 px-3 py-2 font-mono text-[11px] font-bold text-zinc-600 text-left"
                              >
                                {columnIndexToLetter(cIdx)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {sheetRows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className={rIdx === 0 ? 'bg-orange-50/60 font-semibold' : 'hover:bg-zinc-50'}
                            >
                              <td className="border-r border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-center font-mono text-[11px] text-zinc-500 tabular-nums">
                                {rIdx + 1}
                              </td>
                              {Array.from({ length: maxCols }).map((_, cIdx) => {
                                const val = row[cIdx] ?? '';
                                const a1 = `${columnIndexToLetter(cIdx)}${rIdx + 1}`;
                                return (
                                  <td
                                    key={cIdx}
                                    className="group border-r border-zinc-100 px-3 py-1.5 text-zinc-800 max-w-[240px]"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="truncate">{val}</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingCell({
                                            rowIdx: rIdx,
                                            colIdx: cIdx,
                                            a1,
                                            oldValue: val,
                                            newValue: val,
                                          })
                                        }
                                        title={`Editar ${a1}`}
                                        className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-zinc-400 hover:text-orange-600 transition-opacity shrink-0"
                                      >
                                        <Pencil className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()
                )}
              </div>

              {/* Append New Row */}
              {spreadsheetMeta && selectedSheetTitle && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5">
                  <label className="text-xs font-semibold text-zinc-700 shrink-0">
                    Agregar nueva fila (separada por comas):
                  </label>
                  <input
                    type="text"
                    value={newRowText}
                    onChange={(e) => setNewRowText(e.target.value)}
                    placeholder="Ej: Cocina, Preparación, Corte térmico, Sí, ..."
                    className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={requestAppendRow}
                    disabled={!newRowText.trim() || busyAction}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Agregar Fila</span>
                  </button>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Mandatory Explicit Confirmation Modal for Any Mutating / Destructive Workspace Operation */}
      {pendingConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sheets-confirm-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <AlertTriangle
                  className={`h-5 w-5 shrink-0 ${
                    pendingConfirmation.destructive
                      ? 'text-red-700'
                      : 'text-orange-600'
                  }`}
                />
                <h3
                  id="sheets-confirm-title"
                  className="font-display text-base font-bold text-zinc-900"
                >
                  {pendingConfirmation.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingConfirmation(null)}
                disabled={busyAction}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-sm text-zinc-700">
                {pendingConfirmation.description}
              </p>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 space-y-1 text-xs text-zinc-800 font-mono">
                {pendingConfirmation.details.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-zinc-200 bg-zinc-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setPendingConfirmation(null)}
                disabled={busyAction}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmExecute()}
                disabled={busyAction}
                className={`rounded-lg px-4 py-2 text-xs font-bold text-white transition-colors disabled:opacity-50 ${
                  pendingConfirmation.destructive
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-orange-600 hover:bg-orange-700'
                }`}
              >
                {busyAction
                  ? 'Procesando...'
                  : pendingConfirmation.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

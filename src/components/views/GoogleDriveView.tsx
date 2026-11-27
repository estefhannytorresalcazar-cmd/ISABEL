import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { NavSectionId, SstPolicyConfig } from '../../types/gastrobar';
import { buildFormalPolicyHtml } from '../../utils/formalDocuments';
import {
  clearAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from '../../services/googleWorkspaceAuth';
import {
  createDriveFolder,
  downloadDriveFile,
  DriveFileItem,
  DriveMimeFilter,
  ensureSstFolderStructure,
  listDriveFiles,
  renameDriveFile,
  trashOrDeleteDriveFile,
  uploadFileToDrive,
} from '../../services/googleDriveService';
import { WorkspaceAuthError } from '../../services/googleSheetsService';
import { GoogleSignInButton } from '../GoogleSignInButton';

interface GoogleDriveViewProps {
  companyName: string;
  sstPolicy: SstPolicyConfig;
  onNavigate: (section: NavSectionId) => void;
}

interface PendingConfirmation {
  title: string;
  description: string;
  details: string[];
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
}

interface FolderCrumb {
  id: string;
  name: string;
}

function formatBytes(rawSize?: string): string {
  const bytes = Number(rawSize);
  if (!rawSize || Number.isNaN(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getReadableFileType(mimeType: string): string {
  if (mimeType === 'application/vnd.google-apps.folder') return 'Carpeta';
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheet';
  if (mimeType === 'application/vnd.google-apps.document') return 'Google Doc';
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType.startsWith('image/')) return 'Imagen';
  if (mimeType === 'text/html') return 'Documento HTML';
  if (mimeType.includes('csv')) return 'CSV';
  return 'Archivo';
}

export const GoogleDriveView: React.FC<GoogleDriveViewProps> = ({
  companyName,
  sstPolicy,
  onNavigate,
}) => {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mimeFilter, setMimeFilter] = useState<DriveMimeFilter>('all');
  const [folderStack, setFolderStack] = useState<FolderCrumb[]>([
    { id: 'root', name: 'Mi Unidad' },
  ]);

  const [newFolderName, setNewFolderName] = useState('');
  const [renameTarget, setRenameTarget] = useState<{
    file: DriveFileItem;
    nextName: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    linkUrl?: string;
  } | null>(null);
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation | null>(null);

  const activeFolder = folderStack[folderStack.length - 1];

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
        : 'Error al comunicarse con Google Drive.';
    setFeedback({ type: 'error', message: msg });
  }, []);

  const fetchFiles = useCallback(
    async (folderId: string, query: string, filter: DriveMimeFilter) => {
      const token = await getAccessToken();
      if (!token) {
        setNeedsAuth(true);
        return;
      }
      setLoadingFiles(true);
      try {
        const result = await listDriveFiles(token, {
          folderId: query.trim() ? undefined : folderId,
          query,
          mimeFilter: filter,
        });
        setFiles(result);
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
      void fetchFiles(activeFolder.id, searchQuery, mimeFilter);
    }
  }, [needsAuth, activeFolder.id, mimeFilter, fetchFiles]);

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
          message: `Google Drive conectado como ${result.user.email || result.user.displayName}.`,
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
    setFiles([]);
    setFolderStack([{ id: 'root', name: 'Mi Unidad' }]);
    setFeedback(null);
  };

  const openFolder = (folder: DriveFileItem) => {
    setSearchQuery('');
    setFolderStack((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const navigateToCrumb = (index: number) => {
    setSearchQuery('');
    setFolderStack((prev) => prev.slice(0, index + 1));
  };

  // Mutating Actions (All protected by explicit confirmation modal)
  const requestCreateSstStructure = () => {
    const rootName = `SG-SST · ${companyName}`;
    setPendingConfirmation({
      title: 'Crear estructura documental SG-SST en Google Drive',
      description: `Se creará (si no existe) la carpeta raíz "${rootName}" con 5 subcarpetas organizadas por módulo SG-SST:`,
      details: [
        '• 01_Matriz_GTC45',
        '• 02_Politica_y_Organigrama',
        '• 03_Normograma_Legal',
        '• 04_Bateria_Psicosocial',
        '• 05_Plan_Anual_Evidencias',
      ],
      confirmLabel: 'Crear Estructura en Drive',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        const { rootFolder, createdSubfolders } = await ensureSstFolderStructure(
          token,
          companyName
        );
        setFolderStack([
          { id: 'root', name: 'Mi Unidad' },
          { id: rootFolder.id, name: rootFolder.name },
        ]);
        setFeedback({
          type: 'success',
          message:
            createdSubfolders.length > 0
              ? `Carpeta "${rootFolder.name}" lista con ${createdSubfolders.length} subcarpetas creadas.`
              : `Carpeta "${rootFolder.name}" ya existía y fue abierta.`,
          linkUrl: rootFolder.webViewLink,
        });
      },
    });
  };

  const requestCreateCustomFolder = () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    setPendingConfirmation({
      title: 'Crear nueva carpeta en Google Drive',
      description: `Se creará la carpeta "${clean}" dentro de "${activeFolder.name}".`,
      details: [`Carpeta nueva: ${clean}`, `Ubicación: ${activeFolder.name}`],
      confirmLabel: 'Crear Carpeta',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        const created = await createDriveFolder(
          token,
          clean,
          activeFolder.id === 'root' ? undefined : activeFolder.id
        );
        setNewFolderName('');
        await fetchFiles(activeFolder.id, searchQuery, mimeFilter);
        setFeedback({
          type: 'success',
          message: `Carpeta "${created.name}" creada en "${activeFolder.name}".`,
          linkUrl: created.webViewLink,
        });
      },
    });
  };

  const handleFileInputSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPendingConfirmation({
      title: 'Subir archivo de evidencia a Google Drive',
      description: `Se subirá el archivo seleccionado a la carpeta "${activeFolder.name}" en tu Google Drive.`,
      details: [
        `Archivo: ${file.name}`,
        `Tamaño: ${formatBytes(String(file.size))}`,
        `Destino: ${activeFolder.name}`,
      ],
      confirmLabel: 'Subir Archivo',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        const uploaded = await uploadFileToDrive(
          token,
          file,
          file.name,
          file.type || 'application/octet-stream',
          activeFolder.id === 'root' ? undefined : activeFolder.id
        );
        await fetchFiles(activeFolder.id, searchQuery, mimeFilter);
        setFeedback({
          type: 'success',
          message: `Archivo "${uploaded.name}" subido correctamente a Google Drive.`,
          linkUrl: uploaded.webViewLink,
        });
      },
    });
  };

  const requestBackupFormalPolicy = () => {
    const fileName = `FOR-SST-POL-01_Politica_SST_${companyName.replace(/\s+/g, '_')}.html`;
    setPendingConfirmation({
      title: 'Respaldar Política de SST en Google Drive',
      description: `Se guardará el documento formal oficial de la Política de SST en la carpeta "${activeFolder.name}".`,
      details: [
        `Documento: ${fileName}`,
        `Estado firma gerente: ${sstPolicy.signedByGerente ? 'Firmada' : 'Pendiente de firma'}`,
        `Destino: ${activeFolder.name}`,
      ],
      confirmLabel: 'Guardar en Drive',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        const html = buildFormalPolicyHtml(sstPolicy);
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const uploaded = await uploadFileToDrive(
          token,
          blob,
          fileName,
          'text/html',
          activeFolder.id === 'root' ? undefined : activeFolder.id
        );
        await fetchFiles(activeFolder.id, searchQuery, mimeFilter);
        setFeedback({
          type: 'success',
          message: `Política de SST respaldada en Drive como "${uploaded.name}".`,
          linkUrl: uploaded.webViewLink,
        });
      },
    });
  };

  const requestRenameFile = () => {
    if (!renameTarget || !renameTarget.nextName.trim()) return;
    const { file, nextName } = renameTarget;
    setPendingConfirmation({
      title: 'Renombrar elemento en Google Drive',
      description: `Se cambiará el nombre del elemento en Google Drive.`,
      details: [
        `Nombre actual: ${file.name}`,
        `Nuevo nombre: ${nextName.trim()}`,
      ],
      confirmLabel: 'Confirmar Nombre',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        await renameDriveFile(token, file.id, nextName.trim());
        setRenameTarget(null);
        await fetchFiles(activeFolder.id, searchQuery, mimeFilter);
        setFeedback({
          type: 'success',
          message: `Elemento renombrado a "${nextName.trim()}".`,
        });
      },
    });
  };

  const requestTrashOrDeleteFile = (file: DriveFileItem, permanent: boolean) => {
    setPendingConfirmation({
      title: permanent
        ? 'Eliminar permanentemente de Google Drive'
        : 'Enviar a la Papelera de Google Drive',
      description: permanent
        ? `¿Confirmas que deseas eliminar permanentemente "${file.name}"? Esta acción no se puede deshacer.`
        : `¿Deseas mover "${file.name}" a la papelera de Google Drive?`,
      details: [
        `Elemento: ${file.name}`,
        `Tipo: ${getReadableFileType(file.mimeType)}`,
        permanent ? 'Acción: Eliminación definitiva' : 'Acción: Mover a papelera',
      ],
      confirmLabel: permanent ? 'Eliminar Definitivamente' : 'Mover a Papelera',
      destructive: true,
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        await trashOrDeleteDriveFile(token, file.id, permanent);
        await fetchFiles(activeFolder.id, searchQuery, mimeFilter);
        setFeedback({
          type: 'success',
          message: permanent
            ? `"${file.name}" eliminado permanentemente de Google Drive.`
            : `"${file.name}" movido a la papelera de Google Drive.`,
        });
      },
    });
  };

  const handleDownload = async (file: DriveFileItem) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    try {
      await downloadDriveFile(token, file);
    } catch (err) {
      handleApiError(err);
    }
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

  return (
    <div className="space-y-6">
      {/* Header & Auth Card */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-orange-700">
              <HardDrive className="h-4 w-4" />
              <span>Repositorio Documental en Google Drive</span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-500 font-medium">{companyName}</span>
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-zinc-900">
              Gestión de Evidencias, Carpetas y Documentos SG-SST en Drive
            </h2>
            <p className="mt-1 text-sm text-zinc-600 max-w-2xl">
              Organiza carpetas por módulo del SG-SST, sube actas, fotografías y certificados como evidencias, respalda la Política de SST formal y administra tus archivos en Google Drive con confirmación explícita.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('sheets-sync')}
              className="rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
            >
              Ir a Google Sheets
            </button>
          </div>
        </div>

        {/* Auth Bar */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          {needsAuth ? (
            <>
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-zinc-900">
                  Inicia sesión con Google para administrar tus carpetas y archivos en Drive
                </div>
                <div className="text-xs text-zinc-600">
                  El token de acceso se conserva únicamente en memoria durante tu sesión activa.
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
                    Conectado a Google Drive · {user?.displayName || 'Cuenta Google'}
                  </div>
                  <div className="text-xs text-zinc-600 font-mono truncate">
                    {user?.email || 'Sesión activa de Google Workspace'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    void fetchFiles(activeFolder.id, searchQuery, mimeFilter)
                  }
                  disabled={loadingFiles}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingFiles ? 'animate-spin' : ''}`}
                  />
                  <span>Actualizar</span>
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
                  <span>Abrir en Google Drive</span>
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
          {/* Quick SG-SST Actions & Upload Bar */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Acciones Rápidas del Repositorio SG-SST
                </h3>
                <p className="text-xs text-zinc-500">
                  Carpeta destino activa:{' '}
                  <span className="font-semibold text-orange-700">
                    {activeFolder.name}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={requestCreateSstStructure}
                  disabled={busyAction}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50"
                >
                  <FolderPlus className="h-4 w-4" />
                  <span>Crear Carpetas SG-SST</span>
                </button>

                <button
                  type="button"
                  onClick={requestBackupFormalPolicy}
                  disabled={busyAction}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-50"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>Respaldar Política SST</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileInputSelected}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busyAction}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
                >
                  <Upload className="h-4 w-4 text-orange-600" />
                  <span>Subir Archivo a Drive</span>
                </button>
              </div>
            </div>

            {/* New Subfolder + Search + Filter */}
            <div className="grid grid-cols-1 gap-3 border-t border-zinc-100 pt-4 lg:grid-cols-12">
              <div className="lg:col-span-4 flex gap-2">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Nueva carpeta en ubicación actual..."
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={requestCreateCustomFolder}
                  disabled={!newFolderName.trim() || busyAction}
                  className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-45 whitespace-nowrap"
                >
                  Crear
                </button>
              </div>

              <div className="lg:col-span-4 flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        void fetchFiles(activeFolder.id, searchQuery, mimeFilter);
                      }
                    }}
                    placeholder="Buscar en todo Google Drive..."
                    className="w-full rounded-lg border border-zinc-300 bg-white pl-8 pr-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void fetchFiles(activeFolder.id, searchQuery, mimeFilter)
                  }
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
                >
                  Buscar
                </button>
              </div>

              <div className="lg:col-span-4 flex flex-wrap items-center justify-end gap-1">
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'folder', label: 'Carpetas' },
                    { id: 'spreadsheet', label: 'Sheets' },
                    { id: 'document', label: 'Docs/PDF' },
                    { id: 'image', label: 'Imágenes' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setMimeFilter(f.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      mimeFilter === f.id
                        ? 'bg-orange-600 text-white font-semibold'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Drive Explorer Table */}
          <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
            {/* Folder Breadcrumbs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-5 py-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {folderStack.map((crumb, idx) => (
                  <React.Fragment key={crumb.id}>
                    {idx > 0 && (
                      <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
                    )}
                    <button
                      type="button"
                      onClick={() => navigateToCrumb(idx)}
                      className={`rounded px-1.5 py-0.5 font-semibold transition-colors ${
                        idx === folderStack.length - 1
                          ? 'text-orange-700 bg-orange-50'
                          : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60'
                      }`}
                    >
                      {crumb.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>
              <span className="font-mono tabular-nums text-xs text-zinc-500">
                {files.length} elementos
              </span>
            </div>

            {renameTarget && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 border-b border-orange-200 bg-orange-50 px-5 py-3">
                <span className="text-xs font-bold text-orange-900 shrink-0">
                  Renombrar "{renameTarget.file.name}":
                </span>
                <input
                  type="text"
                  value={renameTarget.nextName}
                  onChange={(e) =>
                    setRenameTarget({
                      ...renameTarget,
                      nextName: e.target.value,
                    })
                  }
                  className="flex-1 rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-orange-600 focus:outline-none"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={requestRenameFile}
                    className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700"
                  >
                    Guardar Nombre
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenameTarget(null)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              {loadingFiles ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  Consultando archivos en Google Drive...
                </div>
              ) : files.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  Esta carpeta no contiene elementos que coincidan con tu búsqueda o filtro.
                </div>
              ) : (
                <table className="min-w-full border-collapse text-xs">
                  <thead className="bg-zinc-50 text-zinc-600 border-b border-zinc-200">
                    <tr>
                      <th className="px-5 py-3 text-left font-bold">Nombre</th>
                      <th className="px-4 py-3 text-left font-bold">Tipo</th>
                      <th className="px-4 py-3 text-left font-bold">Tamaño</th>
                      <th className="px-4 py-3 text-left font-bold">
                        Modificado
                      </th>
                      <th className="px-5 py-3 text-right font-bold">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {files.map((file) => {
                      const isFolder =
                        file.mimeType === 'application/vnd.google-apps.folder';
                      const isSheet =
                        file.mimeType ===
                        'application/vnd.google-apps.spreadsheet';
                      const isImg = file.mimeType.startsWith('image/');

                      return (
                        <tr key={file.id} className="hover:bg-zinc-50/80">
                          <td className="px-5 py-3">
                            {isFolder ? (
                              <button
                                type="button"
                                onClick={() => openFolder(file)}
                                className="flex items-center gap-2.5 font-semibold text-zinc-900 hover:text-orange-700 text-left"
                              >
                                <Folder className="h-4 w-4 text-orange-600 shrink-0" />
                                <span>{file.name}</span>
                              </button>
                            ) : (
                              <div className="flex items-center gap-2.5 font-medium text-zinc-900">
                                {isSheet ? (
                                  <FileSpreadsheet className="h-4 w-4 text-emerald-700 shrink-0" />
                                ) : isImg ? (
                                  <ImageIcon className="h-4 w-4 text-orange-600 shrink-0" />
                                ) : (
                                  <FileText className="h-4 w-4 text-red-700 shrink-0" />
                                )}
                                <span className="truncate max-w-xs sm:max-w-md">
                                  {file.name}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-zinc-600 whitespace-nowrap">
                            {getReadableFileType(file.mimeType)}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-zinc-500 whitespace-nowrap">
                            {isFolder ? '—' : formatBytes(file.size)}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-zinc-500 whitespace-nowrap">
                            {file.modifiedTime
                              ? file.modifiedTime.slice(0, 10)
                              : '—'}
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              {file.webViewLink && (
                                <a
                                  href={file.webViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Abrir en Google Drive"
                                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
                                >
                                  <span>Abrir</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {!isFolder && (
                                <button
                                  type="button"
                                  onClick={() => void handleDownload(file)}
                                  title="Descargar archivo"
                                  className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setRenameTarget({
                                    file,
                                    nextName: file.name,
                                  })
                                }
                                title="Renombrar"
                                className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-orange-700"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  requestTrashOrDeleteFile(file, false)
                                }
                                title="Mover a papelera"
                                className="rounded-md border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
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
              )}
            </div>
          </section>
        </>
      )}

      {/* Mandatory Explicit Confirmation Modal */}
      {pendingConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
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
                  id="drive-confirm-title"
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

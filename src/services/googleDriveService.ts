import { WorkspaceAuthError } from './googleSheetsService';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  parents?: string[];
  trashed?: boolean;
}

export type DriveMimeFilter =
  | 'all'
  | 'folder'
  | 'spreadsheet'
  | 'document'
  | 'image';

async function driveFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new WorkspaceAuthError(
      'Tu sesión de Google Workspace expiró o fue revocada. Inicia sesión con Google nuevamente.'
    );
  }

  if (!res.ok) {
    let errDetail = `Error HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) {
        errDetail = errJson.error.message;
      }
    } catch {
      // keep fallback detail
    }
    throw new Error(errDetail);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return (await res.json()) as T;
}

export async function listDriveFiles(
  accessToken: string,
  options?: {
    query?: string;
    folderId?: string;
    mimeFilter?: DriveMimeFilter;
  }
): Promise<DriveFileItem[]> {
  const qParts: string[] = ['trashed=false'];

  if (options?.folderId) {
    const safeFolder = options.folderId.replace(/'/g, "\\'");
    qParts.push(`'${safeFolder}' in parents`);
  }

  if (options?.query && options.query.trim()) {
    const safeQuery = options.query.trim().replace(/'/g, "\\'");
    qParts.push(`name contains '${safeQuery}'`);
  }

  switch (options?.mimeFilter) {
    case 'folder':
      qParts.push("mimeType='application/vnd.google-apps.folder'");
      break;
    case 'spreadsheet':
      qParts.push("mimeType='application/vnd.google-apps.spreadsheet'");
      break;
    case 'document':
      qParts.push(
        "(mimeType='application/vnd.google-apps.document' or mimeType='application/pdf' or mimeType='text/html')"
      );
      break;
    case 'image':
      qParts.push("mimeType contains 'image/'");
      break;
    default:
      break;
  }

  const params = new URLSearchParams({
    q: qParts.join(' and '),
    fields:
      'files(id,name,mimeType,modifiedTime,size,webViewLink,parents,trashed)',
    orderBy: 'folder,modifiedTime desc',
    pageSize: '60',
  });

  const data = await driveFetch<{ files?: DriveFileItem[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken
  );
  return data.files ?? [];
}

export async function createDriveFolder(
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<DriveFileItem> {
  const metadata: Record<string, unknown> = {
    name: folderName.trim(),
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    metadata.parents = [parentId];
  }

  return driveFetch<DriveFileItem>(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink,parents',
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metadata),
    }
  );
}

export async function ensureSstFolderStructure(
  accessToken: string,
  companyName: string
): Promise<{ rootFolder: DriveFileItem; createdSubfolders: string[] }> {
  const rootName = `SG-SST · ${companyName}`.trim();
  const safeRoot = rootName.replace(/'/g, "\\'");
  const searchParams = new URLSearchParams({
    q: `name='${safeRoot}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink)',
    pageSize: '5',
  });

  const existing = await driveFetch<{ files?: DriveFileItem[] }>(
    `https://www.googleapis.com/drive/v3/files?${searchParams.toString()}`,
    accessToken
  );

  const rootFolder =
    existing.files && existing.files.length > 0
      ? existing.files[0]
      : await createDriveFolder(accessToken, rootName);

  const existingSubs = await listDriveFiles(accessToken, {
    folderId: rootFolder.id,
    mimeFilter: 'folder',
  });
  const existingNames = new Set(existingSubs.map((s) => s.name));

  const targetSubfolders = [
    '01_Matriz_GTC45',
    '02_Politica_y_Organigrama',
    '03_Normograma_Legal',
    '04_Bateria_Psicosocial',
    '05_Plan_Anual_Evidencias',
  ];

  const createdSubfolders: string[] = [];
  for (const sub of targetSubfolders) {
    if (!existingNames.has(sub)) {
      await createDriveFolder(accessToken, sub, rootFolder.id);
      createdSubfolders.push(sub);
    }
  }

  return { rootFolder, createdSubfolders };
}

export async function uploadFileToDrive(
  accessToken: string,
  content: Blob,
  fileName: string,
  mimeType: string,
  parentFolderId?: string
): Promise<DriveFileItem> {
  const metadata: Record<string, unknown> = {
    name: fileName,
    mimeType: mimeType || 'application/octet-stream',
  };
  if (parentFolderId) {
    metadata.parents = [parentFolderId];
  }

  const boundary = `palos_llanos_${Date.now()}`;
  const metadataPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
    metadata
  )}\r\n--${boundary}\r\nContent-Type: ${
    mimeType || 'application/octet-stream'
  }\r\n\r\n`;
  const closingPart = `\r\n--${boundary}--`;

  const bodyBlob = new Blob([metadataPart, content, closingPart]);

  return driveFetch<DriveFileItem>(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink,parents',
    accessToken,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: bodyBlob,
    }
  );
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string
): Promise<DriveFileItem> {
  return driveFetch<DriveFileItem>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}?fields=id,name,mimeType,modifiedTime,size,webViewLink`,
    accessToken,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim() }),
    }
  );
}

export async function trashOrDeleteDriveFile(
  accessToken: string,
  fileId: string,
  permanent: boolean
): Promise<void> {
  if (permanent) {
    await driveFetch<Record<string, never>>(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
      accessToken,
      { method: 'DELETE' }
    );
    return;
  }

  await driveFetch<DriveFileItem>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    accessToken,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
    }
  );
}

export async function downloadDriveFile(
  accessToken: string,
  file: DriveFileItem
): Promise<void> {
  let url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    file.id
  )}?alt=media`;
  let targetFileName = file.name;

  if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      file.id
    )}/export?mimeType=application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`;
    if (!targetFileName.toLowerCase().endsWith('.xlsx')) {
      targetFileName = `${targetFileName}.xlsx`;
    }
  } else if (file.mimeType === 'application/vnd.google-apps.document') {
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      file.id
    )}/export?mimeType=application/pdf`;
    if (!targetFileName.toLowerCase().endsWith('.pdf')) {
      targetFileName = `${targetFileName}.pdf`;
    }
  } else if (file.mimeType === 'application/vnd.google-apps.presentation') {
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      file.id
    )}/export?mimeType=application/pdf`;
    if (!targetFileName.toLowerCase().endsWith('.pdf')) {
      targetFileName = `${targetFileName}.pdf`;
    }
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401) {
    throw new WorkspaceAuthError(
      'Tu sesión de Google Workspace expiró o fue revocada. Inicia sesión con Google nuevamente.'
    );
  }
  if (!res.ok) {
    throw new Error(`No se pudo descargar el archivo (HTTP ${res.status}).`);
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = targetFileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
}

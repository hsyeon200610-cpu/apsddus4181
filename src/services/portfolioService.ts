import { INITIAL_PORTFOLIO_DATA } from '../data/initialPortfolio';
import type { PhotoItem, PortfolioData, StorageStatus } from '../types/portfolio';

const DB_NAME = 'han_seungyeon_portfolio_db';
const STORE_NAME = 'portfolio_store';
const DATA_KEY = 'portfolio_v1';
const TOKEN_STORAGE_KEY = 'hsy_admin_token';

function openLocalDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readLocalPortfolio(): Promise<PortfolioData> {
  try {
    const db = await openLocalDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(DATA_KEY);
      req.onsuccess = () => {
        if (req.result) {
          resolve(req.result as PortfolioData);
        } else {
          resolve(INITIAL_PORTFOLIO_DATA);
        }
      };
      req.onerror = () => resolve(INITIAL_PORTFOLIO_DATA);
    });
  } catch {
    return INITIAL_PORTFOLIO_DATA;
  }
}

async function writeLocalPortfolio(data: PortfolioData): Promise<PortfolioData> {
  const payload: PortfolioData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  const db = await openLocalDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(payload, DATA_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  return payload;
}

export function getSavedAdminToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveAdminToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage restriction
  }
}

export async function fetchStatus(): Promise<StorageStatus> {
  try {
    const res = await fetch('/api/status');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error('Status API unavailable');
    }
    return (await res.json()) as StorageStatus;
  } catch {
    return {
      storageMode: 'local',
      storageLabel: '로컬 미리보기 상태 (서버 미연결 · 브라우저 임시 저장)',
      emailConfigured: false,
      emailProviderLabel: '미연결',
    };
  }
}

export async function fetchPortfolio(): Promise<{
  data: PortfolioData;
  serverConnected: boolean;
}> {
  try {
    const res = await fetch('/api/portfolio');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error('Portfolio API unavailable');
    }
    const data = (await res.json()) as PortfolioData;
    return { data, serverConnected: true };
  } catch {
    const localData = await readLocalPortfolio();
    return { data: localData, serverConnected: false };
  }
}

export async function verifyAdminSession(
  token: string | null,
  serverConnected: boolean
): Promise<boolean> {
  if (!token) return false;
  if (!serverConnected) {
    return token === 'local-preview-session';
  }
  try {
    const res = await fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function loginAdmin(
  password: string,
  serverConnected: boolean
): Promise<{ ok: boolean; token?: string; error?: string }> {
  if (!serverConnected) {
    if (password.trim() === '0731') {
      return { ok: true, token: 'local-preview-session' };
    }
    return { ok: false, error: '비밀번호가 일치하지 않습니다.' };
  }

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const payload = (await res.json()) as { ok?: boolean; token?: string; error?: string };
    if (!res.ok || !payload.ok || !payload.token) {
      return { ok: false, error: payload.error || '비밀번호가 일치하지 않습니다.' };
    }
    return { ok: true, token: payload.token };
  } catch {
    return { ok: false, error: '서버 인증 요청에 실패했습니다.' };
  }
}

export async function savePortfolio(
  data: PortfolioData,
  token: string | null,
  serverConnected: boolean
): Promise<PortfolioData> {
  if (!serverConnected) {
    return writeLocalPortfolio(data);
  }
  const res = await fetch('/api/portfolio', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token ?? ''}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || '변경 사항 저장에 실패했습니다.');
  }
  return (await res.json()) as PortfolioData;
}

function readNaturalDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 1200;
      const height = img.naturalHeight || 1600;
      URL.revokeObjectURL(objectUrl);
      resolve({ width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ width: 1200, height: 1600 });
    };
    img.src = objectUrl;
  });
}

function fileToOriginalDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function uploadOriginalPhoto(
  file: File,
  token: string | null,
  serverConnected: boolean
): Promise<PhotoItem> {
  const { width, height } = await readNaturalDimensions(file);
  const cleanBaseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  if (!serverConnected) {
    const dataUrl = await fileToOriginalDataUrl(file);
    return {
      id,
      url: dataUrl,
      title: cleanBaseName || 'Untitled',
      caption: '',
      alt: cleanBaseName || 'Han Seungyeon photograph',
      width,
      height,
      uploadedAt: new Date().toISOString(),
    };
  }

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'x-file-type': file.type || 'application/octet-stream',
      'x-file-name': encodeURIComponent(file.name),
      Authorization: `Bearer ${token ?? ''}`,
    },
    body: file,
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || '사진 업로드에 실패했습니다.');
  }

  const uploaded = (await res.json()) as { url: string; filename: string };
  return {
    id,
    url: uploaded.url,
    filename: uploaded.filename,
    title: cleanBaseName || 'Untitled',
    caption: '',
    alt: cleanBaseName || 'Han Seungyeon photograph',
    width,
    height,
    uploadedAt: new Date().toISOString(),
  };
}

export async function deleteUploadedFile(
  filename: string | undefined,
  token: string | null,
  serverConnected: boolean
): Promise<void> {
  if (!filename || !serverConnected || !token) return;
  try {
    await fetch(`/api/uploads/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Non-fatal cleanup
  }
}

export async function sendContactInquiry(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      message?: string;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      message: data.message,
      error: data.error,
    };
  } catch {
    return {
      ok: false,
      error: '네트워크 오류로 인해 서버와 연결하지 못했습니다.',
    };
  }
}

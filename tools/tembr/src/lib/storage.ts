import { DEFAULT_MASTERING } from '../data/catalog';
import type {
  CustomMasteringPreset,
  DeliverySettings,
  ExportBitrate,
  HistoryEntry,
  MasteringParams,
} from '../types';

const LS_DELIVERY_KEY = 'tembr:delivery:v1';
const LS_MASTERING_KEY = 'tembr:mastering:v1';
const LS_PRESETS_KEY = 'tembr:presets:v1';
const LS_BITRATE_KEY = 'tembr:bitrate:v1';
const LS_TEXT_KEY = 'tembr:studio-text:v1';

const IDB_NAME = 'tembr-studio-db';
const IDB_VERSION = 1;
const IDB_STORE = 'history';
const MAX_HISTORY_ITEMS = 40;

export const DEFAULT_DELIVERY: DeliverySettings = {
  voice: 'Kore',
  model: 'gemini-3.8-flash-lite-tts',
  language: 'ru-RU',
  timbre: 'natural',
  emotion: 'neutral',
  tempo: 'normal',
  customStyle: '',
  styleIdea: '',
};

export function loadDelivery(): DeliverySettings {
  try {
    const raw = localStorage.getItem(LS_DELIVERY_KEY);
    if (!raw) return { ...DEFAULT_DELIVERY };
    return { ...DEFAULT_DELIVERY, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_DELIVERY };
  }
}

export function saveDelivery(settings: DeliverySettings): void {
  try {
    localStorage.setItem(LS_DELIVERY_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadStudioText(): string {
  try {
    const raw = localStorage.getItem(LS_TEXT_KEY);
    if (raw !== null) return raw;
    return 'Добро пожаловать в «Тембр». Это студия синтеза речи, где можно настроить характер голоса, расставить живые паузы и дыхание, выполнить мастеринг в реальном времени и скачать готовый файл в MP3 или WAV.';
  } catch {
    return '';
  }
}

export function saveStudioText(text: string): void {
  try {
    localStorage.setItem(LS_TEXT_KEY, text);
  } catch {
    // Ignore
  }
}

export function loadMastering(): MasteringParams {
  try {
    const raw = localStorage.getItem(LS_MASTERING_KEY);
    if (!raw) return { ...DEFAULT_MASTERING };
    return { ...DEFAULT_MASTERING, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_MASTERING };
  }
}

export function saveMastering(params: MasteringParams): void {
  try {
    localStorage.setItem(LS_MASTERING_KEY, JSON.stringify(params));
  } catch {
    // Ignore
  }
}

export function loadCustomPresets(): CustomMasteringPreset[] {
  try {
    const raw = localStorage.getItem(LS_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPresets(presets: CustomMasteringPreset[]): void {
  try {
    localStorage.setItem(LS_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // Ignore
  }
}

export function loadBitrate(): ExportBitrate {
  try {
    const raw = localStorage.getItem(LS_BITRATE_KEY);
    const num = Number(raw);
    if (num === 128 || num === 192 || num === 320) return num;
    return 192;
  } catch {
    return 192;
  }
}

export function saveBitrate(bitrate: ExportBitrate): void {
  try {
    localStorage.setItem(LS_BITRATE_KEY, String(bitrate));
  } catch {
    // Ignore
  }
}

function openHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        const store = db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listHistoryEntries(): Promise<HistoryEntry[]> {
  try {
    const db = await openHistoryDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as HistoryEntry[]) || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

export async function addHistoryEntry(entry: HistoryEntry): Promise<HistoryEntry[]> {
  const db = await openHistoryDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    store.put(entry);

    const getAllReq = store.getAll();
    getAllReq.onsuccess = () => {
      const items = (getAllReq.result as HistoryEntry[]) || [];
      items.sort((a, b) => b.createdAt - a.createdAt);
      if (items.length > MAX_HISTORY_ITEMS) {
        const toDelete = items.slice(MAX_HISTORY_ITEMS);
        for (const old of toDelete) {
          store.delete(old.id);
        }
      }
    };

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });

  return listHistoryEntries();
}

export async function deleteHistoryEntry(id: string): Promise<HistoryEntry[]> {
  const db = await openHistoryDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
  return listHistoryEntries();
}

export async function clearHistoryEntries(): Promise<void> {
  const db = await openHistoryDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

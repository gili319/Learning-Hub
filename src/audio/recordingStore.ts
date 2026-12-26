import type { VowelId } from '../types/game';

const DB_NAME = 'SoundMonsterAudioDB';
const DB_VERSION = 1;
const STORE_NAME = 'recordings';

export interface StoredRecording {
  key: string;
  blob: Blob;
  mimeType: string;
  updatedAt: number;
}

interface BackupRecord {
  key: string;
  mimeType: string;
  base64: string;
  updatedAt: number;
}

interface AudioBackupPayload {
  version: 1;
  app: 'sound-monster' | 'sound-garden';
  exportedAt: string;
  recordings: BackupRecord[];
}

export function letterAudioKey(letterId: string): string {
  return `letter:${letterId}`;
}

export function wordAudioKey(wordId: string): string {
  return `word:${wordId}`;
}

export function syllableAudioKey(consonant: string, vowel: VowelId): string {
  return `syllable:${consonant}_${vowel}`;
}

export function phraseAudioKey(phraseId: string): string {
  return `phrase:${phraseId}`;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
    };
  });

  return dbPromise;
}

export async function saveRecording(key: string, blob: Blob): Promise<void> {
  const db = await openDatabase();
  const record: StoredRecording = {
    key,
    blob,
    mimeType: blob.type || 'audio/webm',
    updatedAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save recording.'));
  });
}

export async function getRecording(key: string): Promise<Blob | null> {
  try {
    const db = await openDatabase();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        const result = req.result as StoredRecording | undefined;
        resolve(result?.blob ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteRecording(key: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete recording.'));
  });
}

export async function listRecordingKeys(): Promise<Set<string>> {
  try {
    const db = await openDatabase();
    const keys = await new Promise<IDBValidKey[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return new Set(keys.filter((k): k is string => typeof k === 'string'));
  } catch {
    return new Set();
  }
}

export async function getAllRecordings(): Promise<StoredRecording[]> {
  const db = await openDatabase();
  return await new Promise<StoredRecording[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as StoredRecording[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to encode blob.'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'audio/webm' });
}

export async function exportAllRecordingsToJson(): Promise<string> {
  const all = await getAllRecordings();
  const recordings: BackupRecord[] = [];

  for (const item of all) {
    const base64 = await blobToBase64(item.blob);
    recordings.push({
      key: item.key,
      mimeType: item.mimeType || item.blob.type || 'audio/webm',
      base64,
      updatedAt: item.updatedAt,
    });
  }

  const payload: AudioBackupPayload = {
    version: 1,
    app: 'sound-garden',
    exportedAt: new Date().toISOString(),
    recordings,
  };

  return JSON.stringify(payload, null, 2);
}

export async function importRecordingsFromJson(jsonText: string): Promise<number> {
  const parsed = JSON.parse(jsonText) as Partial<AudioBackupPayload>;
  if (
    !parsed ||
    (parsed.app !== 'sound-monster' && parsed.app !== 'sound-garden') ||
    !Array.isArray(parsed.recordings)
  ) {
    throw new Error('קובץ הגיבוי אינו תקין.');
  }

  let count = 0;
  for (const rec of parsed.recordings) {
    if (
      typeof rec.key === 'string' &&
      typeof rec.base64 === 'string' &&
      rec.base64.length > 0
    ) {
      const blob = base64ToBlob(rec.base64, rec.mimeType || 'audio/webm');
      await saveRecording(rec.key, blob);
      count++;
    }
  }
  return count;
}

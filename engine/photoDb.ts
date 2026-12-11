/**
 * Idea #3 — Persistent IndexedDB Live 3D Tabloid Photo Archive (`v7.29`)
 * Stores real [P] Viewfinder captures as compact binary PNG Blobs in IndexedDB
 * (zero localStorage bloat, survives full page reloads, caps cleanly at 36 photos!).
 */
import type {CapturedTabloidPhoto, PhotoGrade} from './photoScoring';

const DB_NAME = 'prison_romance_photos_v1';
const DB_VERSION = 1;
const STORE_NAME = 'photos';
const MAX_PERSISTED_PHOTOS = 36;

interface StoredPhotoRecord {
  id: string;
  createdAt: number;
  blob: Blob;
  headline: string;
  rank: PhotoGrade;
  score: number;
  stageName: string;
  timestamp: string;
  tags: string[];
  vantage2F?: boolean;
  subjectCount?: number;
  hasDirector?: boolean;
}

function openPhotoDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, {keyPath: 'id'});
          store.createIndex('createdAt', 'createdAt', {unique: false});
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const raw = atob(parts[1]);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      bytes[i] = raw.charCodeAt(i);
    }
    return new Blob([bytes], {type: mime});
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    } catch {
      resolve('');
    }
  });
}

export async function loadPersistedPhotos(): Promise<CapturedTabloidPhoto[]> {
  const db = await openPhotoDb();
  if (!db) return [];
  try {
    const records: StoredPhotoRecord[] = await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredPhotoRecord[]) ?? []);
      req.onerror = () => resolve([]);
    });
    records.sort((a, b) => b.createdAt - a.createdAt);
    const limited = records.slice(0, MAX_PERSISTED_PHOTOS);
    const out: CapturedTabloidPhoto[] = [];
    for (let i = 0; i < limited.length; i++) {
      const r = limited[i];
      const dataUrl = await blobToDataUrl(r.blob);
      if (!dataUrl) continue;
      out.push({
        id: r.id,
        dataUrl,
        headline: r.headline,
        rank: r.rank,
        score: r.score,
        stageName: r.stageName,
        timestamp: r.timestamp,
        tags: r.tags ?? [],
        vantage2F: r.vantage2F,
        subjectCount: r.subjectCount,
        hasDirector: r.hasDirector,
      });
    }
    return out;
  } catch {
    return [];
  } finally {
    db.close();
  }
}

export async function savePersistedPhoto(
  photo: CapturedTabloidPhoto,
): Promise<void> {
  const blob = dataUrlToBlob(photo.dataUrl);
  if (!blob) return;
  const db = await openPhotoDb();
  if (!db) return;
  try {
    const rec: StoredPhotoRecord = {
      id: photo.id,
      createdAt: Date.now(),
      blob,
      headline: photo.headline,
      rank: photo.rank,
      score: photo.score,
      stageName: photo.stageName,
      timestamp: photo.timestamp,
      tags: photo.tags,
      vantage2F: photo.vantage2F,
      subjectCount: photo.subjectCount,
      hasDirector: photo.hasDirector,
    };
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(rec);
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const all = (getAllReq.result as StoredPhotoRecord[]) ?? [];
        if (all.length > MAX_PERSISTED_PHOTOS) {
          all.sort((a, b) => b.createdAt - a.createdAt);
          for (let i = MAX_PERSISTED_PHOTOS; i < all.length; i++) {
            store.delete(all[i].id);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Graceful no-op in restricted browsing contexts
  } finally {
    db.close();
  }
}

export async function deletePersistedPhoto(id: string): Promise<void> {
  const db = await openPhotoDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  } finally {
    db.close();
  }
}

export async function clearPersistedPhotos(): Promise<void> {
  const db = await openPhotoDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  } finally {
    db.close();
  }
}

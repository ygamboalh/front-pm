import { resolveStoreImage } from './api';

const DB_NAME = 'pm-storefront';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
const SNAPSHOT_KEY = 'current';
const SNAPSHOT_VERSION = 1;
const IMAGE_CACHE_NAME = 'pm-store-images';
const IMAGE_PREFETCH_CONCURRENCY = 4;
const IMAGE_PREFETCH_MAX = 1500;

let imagePrefetchPromise = null;

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readStorefrontSnapshot() {
  try {
    const database = await openDatabase();

    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).get(SNAPSHOT_KEY);

      request.onsuccess = () => {
        const record = request.result;
        database.close();

        if (
          !record ||
          record.version !== SNAPSHOT_VERSION ||
          !record.data ||
          !Array.isArray(record.data.available) ||
          !Array.isArray(record.data.coming)
        ) {
          resolve(null);
          return;
        }

        resolve({
          data: record.data,
          savedAt: record.savedAt || null,
        });
      };

      request.onerror = () => {
        database.close();
        reject(request.error);
      };
    });
  } catch {
    return null;
  }
}

export async function writeStorefrontSnapshot(data) {
  const savedAt = new Date().toISOString();

  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().catch(() => undefined);
    }

    const database = await openDatabase();

    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put(
        {
          version: SNAPSHOT_VERSION,
          savedAt,
          data,
        },
        SNAPSHOT_KEY,
      );
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });

    database.close();
    return savedAt;
  } catch {
    return null;
  }
}

function collectStorefrontImageUrls(data) {
  const urls = new Set();

  const add = (value) => {
    const url = resolveStoreImage(value);
    if (url) urls.add(url);
  };

  for (const product of [...(data?.available ?? []), ...(data?.coming ?? [])]) {
    add(product.image);
    add(product.imageThumb);
  }

  for (const resource of data?.resources ?? []) {
    add(resource.thumb);
    add(resource.url);
  }

  return [...urls];
}

async function cacheImageUrls(urls) {
  if (typeof caches === 'undefined' || urls.length === 0) return;

  const cache = await caches.open(IMAGE_CACHE_NAME);
  let cursor = 0;

  const worker = async () => {
    while (cursor < urls.length) {
      const url = urls[cursor];
      cursor += 1;

      try {
        const existing = await cache.match(url);
        if (existing) continue;

        const response = await fetch(url, { credentials: 'omit' });
        if (response.ok) {
          await cache.put(url, response.clone());
        }
      } catch {
        // Si falla una imagen, se reintentará en la próxima sincronización.
      }
    }
  };

  await Promise.all(
    Array.from({ length: IMAGE_PREFETCH_CONCURRENCY }, () => worker()),
  );
}

export function scheduleStorefrontImagePrefetch(data) {
  if (typeof window === 'undefined' || typeof caches === 'undefined') return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  if (navigator.connection?.saveData) return;
  if (imagePrefetchPromise) return;

  const urls = collectStorefrontImageUrls(data).slice(0, IMAGE_PREFETCH_MAX);
  if (urls.length === 0) return;

  const start = () => {
    imagePrefetchPromise = cacheImageUrls(urls).finally(() => {
      imagePrefetchPromise = null;
    });
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(start, { timeout: 4000 });
  } else {
    window.setTimeout(start, 1500);
  }
}

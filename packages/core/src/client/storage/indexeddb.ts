// src/client/storage/indexeddb.ts
// IndexedDB storage adapter for client-side caching

import { openDB, IDBPDatabase, DBSchema } from 'idb';
import type { StorageProvider, QueryOptions } from '../../storage/adapters/types.js';
import { withCache, type CacheConfig } from './cache.js';

interface JulesDB extends DBSchema {
  sessions: {
    key: string;
    value: any;
  };
  activities: {
    key: string;
    value: any;
  };
}

/**
 * Configuration for IndexedDB storage.
 */
export interface IndexedDBStorageOptions {
  /** Database name */
  database: string;
  /** Database version */
  version: number;
}

/**
 * Creates an IndexedDB storage adapter.
 *
 * @param options Configuration options
 * @returns Storage provider instance
 *
 * @example
 * ```typescript
 * import { IndexedDBStorage } from 'modjules/client';
 *
 * const storage = IndexedDBStorage({
 *   database: 'Jules',
 *   version: 1,
 * });
 * ```
 */
export function IndexedDBStorage(
  options: IndexedDBStorageOptions,
): StorageProvider {
  const { database, version } = options;
  let dbPromise: Promise<IDBPDatabase<JulesDB>> | null = null;

  function getDb(): Promise<IDBPDatabase<JulesDB>> {
    if (!dbPromise) {
      dbPromise = openDB<JulesDB>(database, version, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('sessions')) {
            db.createObjectStore('sessions', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('activities')) {
            db.createObjectStore('activities', { keyPath: 'id' });
          }
        },
      });
    }
    return dbPromise;
  }

  return {
    async get<T>(source: 'sessions' | 'activities', id: string): Promise<T | null> {
      const db = await getDb();
      const store = db.transaction(source, 'readonly').objectStore(source);
      const result = await store.get(id);
      return (result as T) || null;
    },

    async set<T>(source: 'sessions' | 'activities', id: string, data: T): Promise<void> {
      const db = await getDb();
      const store = db.transaction(source, 'readwrite').objectStore(source);
      await store.put({ ...(data as any), id });
    },

    async delete(source: 'sessions' | 'activities', id: string): Promise<void> {
      const db = await getDb();
      const store = db.transaction(source, 'readwrite').objectStore(source);
      await store.delete(id);
    },

    async find<T>(
      source: 'sessions' | 'activities',
      options?: QueryOptions,
    ): Promise<T[]> {
      const db = await getDb();
      const store = db.transaction(source, 'readonly').objectStore(source);
      const results: T[] = [];

      if (options?.id) {
        const item = await store.get(options.id);
        if (item) {
          results.push(item as T);
        }
        return results;
      }

      let cursor = await store.openCursor();
      let offset = 0;
      const limit = options?.limit || Infinity;

      while (cursor) {
        // Apply offset
        if (offset < (options?.offset || 0)) {
          offset++;
          cursor = await cursor.continue();
          continue;
        }

        // Apply limit
        if (results.length >= limit) {
          break;
        }

        // Apply where filters (simple equality checks)
        if (options?.where) {
          let matches = true;
          for (const [key, value] of Object.entries(options.where)) {
            if ((cursor.value as any)[key] !== value) {
              matches = false;
              break;
            }
          }
          if (!matches) {
            cursor = await cursor.continue();
            continue;
          }
        }

        results.push(cursor.value as T);
        cursor = await cursor.continue();
      }

      // Apply ordering
      if (options?.orderBy) {
        results.sort((a, b) => {
          const aVal = (a as any)[options.orderBy!];
          const bVal = (b as any)[options.orderBy!];
          const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
          return options.order === 'desc' ? -comparison : comparison;
        });
      }

      return results;
    },
  };
}

/**
 * Creates an IndexedDB storage adapter with caching support.
 * The returned object has a `.cache()` method to enable LRU/SWR caching.
 */
export function createIndexedDBStorage(options: IndexedDBStorageOptions) {
  const storage = IndexedDBStorage(options);
  return {
    ...storage,
    cache(config: CacheConfig) {
      return withCache(storage, config);
    },
  };
}

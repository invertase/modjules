// src/client/storage/localstorage.ts
// LocalStorage adapter for client-side caching

import type { StorageProvider, QueryOptions } from '../../storage/adapters/types.js';
import { withCache, type CacheConfig } from './cache.js';

/**
 * Configuration for LocalStorage adapter.
 */
export interface LocalStorageOptions {
  /** Key prefix for all stored items */
  prefix?: string;
}

/**
 * Creates a LocalStorage adapter.
 *
 * @param options Configuration options
 * @returns Storage provider instance
 *
 * @example
 * ```typescript
 * import { LocalStorageAdapter } from 'modjules/client';
 *
 * const storage = LocalStorageAdapter({ prefix: 'jules' });
 * ```
 */
export function LocalStorageAdapter(
  options: LocalStorageOptions = {},
): StorageProvider {
  const { prefix = 'jules' } = options;

  function getKey(source: 'sessions' | 'activities', id: string): string {
    return `${prefix}:${source}:${id}`;
  }

  function getAllKeys(source: 'sessions' | 'activities'): string[] {
    const keys: string[] = [];
    const prefixKey = `${prefix}:${source}:`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefixKey)) {
        keys.push(key);
      }
    }
    return keys;
  }

  return {
    async get<T>(source: 'sessions' | 'activities', id: string): Promise<T | null> {
      try {
        const key = getKey(source, id);
        const item = localStorage.getItem(key);
        if (!item) return null;
        return JSON.parse(item) as T;
      } catch {
        return null;
      }
    },

    async set<T>(source: 'sessions' | 'activities', id: string, data: T): Promise<void> {
      try {
        const key = getKey(source, id);
        localStorage.setItem(key, JSON.stringify(data));
      } catch (error) {
        // Handle quota exceeded errors
        if (error instanceof DOMException && error.name === 'QuotaExceededError') {
          throw new Error('LocalStorage quota exceeded');
        }
        throw error;
      }
    },

    async delete(source: 'sessions' | 'activities', id: string): Promise<void> {
      const key = getKey(source, id);
      localStorage.removeItem(key);
    },

    async find<T>(
      source: 'sessions' | 'activities',
      options?: QueryOptions,
    ): Promise<T[]> {
      const keys = getAllKeys(source);
      const results: T[] = [];

      for (const key of keys) {
        try {
          const item = localStorage.getItem(key);
          if (!item) continue;

          const data = JSON.parse(item) as T;
          const id = key.replace(`${prefix}:${source}:`, '');

          // Apply ID filter
          if (options?.id && id !== options.id) {
            continue;
          }

          // Apply where filters
          if (options?.where) {
            let matches = true;
            for (const [filterKey, filterValue] of Object.entries(options.where)) {
              if ((data as any)[filterKey] !== filterValue) {
                matches = false;
                break;
              }
            }
            if (!matches) continue;
          }

          results.push(data);
        } catch {
          // Skip invalid items
          continue;
        }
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

      // Apply offset and limit
      const offset = options?.offset || 0;
      const limit = options?.limit || Infinity;
      return results.slice(offset, offset + limit);
    },
  };
}

/**
 * Creates a LocalStorage adapter with caching support.
 * The returned object has a `.cache()` method to enable LRU/SWR caching.
 */
export function createLocalStorageAdapter(options: LocalStorageOptions = {}) {
  const storage = LocalStorageAdapter(options);
  return {
    ...storage,
    cache(config: CacheConfig) {
      return withCache(storage, config);
    },
  };
}

// src/client/storage/cache.ts
// LRU/SWR cache wrapper for storage adapters

import type { StorageProvider } from '../../storage/adapters/types.js';

/**
 * Cache configuration for LRU and SWR.
 */
export interface CacheConfig {
  /** Maximum number of items to cache (LRU) */
  lru?: number;
  /** Stale-while-revalidate time in seconds */
  swr?: number;
}

/**
 * Cache metadata stored alongside cached items.
 */
interface CacheMetadata {
  timestamp: number;
  accessCount: number;
  lastAccessed: number;
}

/**
 * Wraps a storage provider with LRU and SWR caching.
 *
 * @param storage The underlying storage provider
 * @param config Cache configuration
 * @returns Storage provider with caching
 *
 * @example
 * ```typescript
 * import { IndexedDBStorage } from 'modjules/client';
 * import { withCache } from 'modjules/client';
 *
 * const storage = withCache(
 *   IndexedDBStorage({ database: 'Jules', version: 1 }),
 *   { lru: 1000, swr: 300 }
 * );
 * ```
 */
export function withCache(
  storage: StorageProvider,
  config: CacheConfig,
): StorageProvider {
  const { lru = Infinity, swr = 0 } = config;

  /**
   * Gets cache metadata for an item.
   */
  async function getMetadata(
    source: 'sessions' | 'activities',
    id: string,
  ): Promise<CacheMetadata | null> {
    try {
      const metadata = await storage.get<CacheMetadata>(
        source,
        `__cache_meta:${id}`,
      );
      return metadata;
    } catch {
      return null;
    }
  }

  /**
   * Sets cache metadata for an item.
   */
  async function setMetadata(
    source: 'sessions' | 'activities',
    id: string,
    metadata: CacheMetadata,
  ): Promise<void> {
    await storage.set(source, `__cache_meta:${id}`, metadata);
  }

  /**
   * Updates access metadata for LRU.
   */
  async function updateAccess(
    source: 'sessions' | 'activities',
    id: string,
  ): Promise<void> {
    const metadata = await getMetadata(source, id);
    if (metadata) {
      metadata.accessCount++;
      metadata.lastAccessed = Date.now();
      await setMetadata(source, id, metadata);
    }
  }

  /**
   * Evicts least recently used items if we exceed the LRU limit.
   */
  async function evictLRU(source: 'sessions' | 'activities'): Promise<void> {
    if (lru === Infinity) return;

    // Get all items and their metadata
    const allItems = await storage.find<{ id: string }>(source, {});
    const itemsWithMetadata: Array<{ id: string; metadata: CacheMetadata }> = [];

    for (const item of allItems) {
      // Skip metadata items themselves
      if (item.id.startsWith('__cache_meta:')) continue;

      const metadata = await getMetadata(source, item.id);
      if (metadata) {
        itemsWithMetadata.push({ id: item.id, metadata });
      }
    }

    if (itemsWithMetadata.length <= lru) return;

    // Sort by last accessed time (oldest first)
    itemsWithMetadata.sort((a, b) => a.metadata.lastAccessed - b.metadata.lastAccessed);

    // Evict oldest items
    const toEvict = itemsWithMetadata.slice(0, itemsWithMetadata.length - lru);
    for (const item of toEvict) {
      await storage.delete(source, item.id);
      await storage.delete(source, `__cache_meta:${item.id}`);
    }
  }

  return {
    async get<T>(source: 'sessions' | 'activities', id: string): Promise<T | null> {
      const metadata = await getMetadata(source, id);
      const now = Date.now();

      // Check if item exists and is not expired
      if (metadata) {
        const age = (now - metadata.timestamp) / 1000;

        // Check SWR: if stale but within SWR window, return stale data
        if (swr > 0 && age > swr) {
          // Item is stale, but we can return it if within SWR window
          // For now, we'll return it and let the caller decide
          await updateAccess(source, id);
          const data = await storage.get<T>(source, id);
          return data;
        }

        // Item is fresh
        await updateAccess(source, id);
        return await storage.get<T>(source, id);
      }

      return null;
    },

    async set<T>(
      source: 'sessions' | 'activities',
      id: string,
      data: T,
    ): Promise<void> {
      await storage.set(source, id, data);
      await setMetadata(source, id, {
        timestamp: Date.now(),
        accessCount: 1,
        lastAccessed: Date.now(),
      });
      await evictLRU(source);
    },

    async delete(source: 'sessions' | 'activities', id: string): Promise<void> {
      await storage.delete(source, id);
      await storage.delete(source, `__cache_meta:${id}`);
    },

    async find<T>(
      source: 'sessions' | 'activities',
      options?: import('../../storage/adapters/types.js').QueryOptions,
    ): Promise<T[]> {
      // For find operations, we don't apply caching logic
      // as it's more complex to cache query results
      return storage.find<T>(source, options);
    },
  };
}

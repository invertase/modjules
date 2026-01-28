// src/storage/adapters/memory.ts
// MemoryStorage adapter - wraps existing MemoryStorage and MemorySessionStorage

import { MemoryStorage, MemorySessionStorage } from '../memory.js';
import type { StorageProvider, QueryOptions } from './types.js';
import type { Activity, SessionResource } from '../../types.js';

/**
 * MemoryStorage adapter that uses in-memory storage.
 * Wraps the existing MemoryStorage and MemorySessionStorage implementations.
 */
export class MemoryStorageAdapter implements StorageProvider {
  private sessionStorage: MemorySessionStorage;
  private activityStorages: Map<string, MemoryStorage> = new Map();

  constructor() {
    this.sessionStorage = new MemorySessionStorage();
  }

  private getActivityStorage(sessionId: string): MemoryStorage {
    if (!this.activityStorages.has(sessionId)) {
      this.activityStorages.set(sessionId, new MemoryStorage());
    }
    return this.activityStorages.get(sessionId)!;
  }

  async get<T>(source: 'sessions' | 'activities', id: string): Promise<T | null> {
    if (source === 'sessions') {
      await this.sessionStorage.init();
      const cached = await this.sessionStorage.get(id);
      return (cached?.resource as T) ?? null;
    } else {
      // For activities, we need sessionId
      // Activities are stored per-session, so we need to extract sessionId from id
      // For now, assume id format is "sessionId:activityId" or just use a default
      throw new Error(
        'MemoryStorageAdapter.get() for activities requires sessionId. Use session-specific storage instead.',
      );
    }
  }

  async set<T>(source: 'sessions' | 'activities', id: string, data: T): Promise<void> {
    if (source === 'sessions') {
      await this.sessionStorage.init();
      await this.sessionStorage.upsert(data as SessionResource);
    } else {
      throw new Error(
        'MemoryStorageAdapter.set() for activities requires sessionId. Use session-specific storage instead.',
      );
    }
  }

  async delete(source: 'sessions' | 'activities', id: string): Promise<void> {
    if (source === 'sessions') {
      await this.sessionStorage.init();
      await this.sessionStorage.delete(id);
      // Also clean up activity storage for this session
      this.activityStorages.delete(id);
    } else {
      throw new Error(
        'MemoryStorageAdapter.delete() for activities requires sessionId. Use session-specific storage instead.',
      );
    }
  }

  async find<T>(source: 'sessions' | 'activities', options?: QueryOptions): Promise<T[]> {
    if (source === 'sessions') {
      await this.sessionStorage.init();
      const results: T[] = [];
      let count = 0;
      const limit = options?.limit ?? Infinity;
      const offset = options?.offset ?? 0;

      for await (const entry of this.sessionStorage.scanIndex()) {
        // Apply filters
        if (options?.id && entry.id !== options.id) continue;
        if (options?.where) {
          let matches = true;
          for (const [key, value] of Object.entries(options.where)) {
            if (key === 'state' && entry.state !== value) {
              matches = false;
              break;
            }
            if (key === 'title' && !entry.title.includes(value)) {
              matches = false;
              break;
            }
          }
          if (!matches) continue;
        }

        // Apply offset
        if (count < offset) {
          count++;
          continue;
        }

        // Get full session
        const cached = await this.sessionStorage.get(entry.id);
        if (cached) {
          results.push(cached.resource as T);
          count++;
          if (results.length >= limit) break;
        }
      }

      return results;
    } else {
      throw new Error(
        'MemoryStorageAdapter.find() for activities requires sessionId. Use session-specific storage instead.',
      );
    }
  }
}

/**
 * Creates a MemoryStorageAdapter instance.
 */
export function createMemoryStorage(): MemoryStorageAdapter {
  return new MemoryStorageAdapter();
}

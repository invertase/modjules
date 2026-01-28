// src/storage/adapters/file.ts
// FileStorage adapter - wraps existing NodeFileStorage and NodeSessionStorage

import { NodeFileStorage, NodeSessionStorage } from '../node-fs.js';
import type { StorageProvider, QueryOptions } from './types.js';
import type { Activity, SessionResource } from '../../types.js';
import { getRootDir } from '../root.js';

/**
 * FileStorage adapter that uses the filesystem for storage.
 * Wraps the existing NodeFileStorage and NodeSessionStorage implementations.
 */
export class FileStorage implements StorageProvider {
  private rootDir: string;

  constructor(rootDir?: string) {
    this.rootDir = rootDir ?? getRootDir();
  }

  async get<T>(source: 'sessions' | 'activities', id: string): Promise<T | null> {
    if (source === 'sessions') {
      const storage = new NodeSessionStorage(this.rootDir);
      await storage.init();
      const cached = await storage.get(id);
      return (cached?.resource as T) ?? null;
    } else {
      // For activities, we need the sessionId
      // This is a limitation - activities are stored per-session
      // We'll need to extract sessionId from the id or require it
      throw new Error(
        'FileStorage.get() for activities requires sessionId. Use session-specific storage instead.',
      );
    }
  }

  async set<T>(source: 'sessions' | 'activities', id: string, data: T): Promise<void> {
    if (source === 'sessions') {
      const storage = new NodeSessionStorage(this.rootDir);
      await storage.init();
      await storage.upsert(data as SessionResource);
    } else {
      throw new Error(
        'FileStorage.set() for activities requires sessionId. Use session-specific storage instead.',
      );
    }
  }

  async delete(source: 'sessions' | 'activities', id: string): Promise<void> {
    if (source === 'sessions') {
      const storage = new NodeSessionStorage(this.rootDir);
      await storage.init();
      await storage.delete(id);
    } else {
      throw new Error(
        'FileStorage.delete() for activities requires sessionId. Use session-specific storage instead.',
      );
    }
  }

  async find<T>(source: 'sessions' | 'activities', options?: QueryOptions): Promise<T[]> {
    if (source === 'sessions') {
      const storage = new NodeSessionStorage(this.rootDir);
      await storage.init();
      const results: T[] = [];
      let count = 0;
      const limit = options?.limit ?? Infinity;
      const offset = options?.offset ?? 0;

      for await (const entry of storage.scanIndex()) {
        // Apply filters
        if (options?.id && entry.id !== options.id) continue;
        if (options?.where) {
          // Simple where matching - can be enhanced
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
        const cached = await storage.get(entry.id);
        if (cached) {
          results.push(cached.resource as T);
          count++;
          if (results.length >= limit) break;
        }
      }

      return results;
    } else {
      throw new Error(
        'FileStorage.find() for activities requires sessionId. Use session-specific storage instead.',
      );
    }
  }
}

/**
 * Creates a FileStorage instance.
 * @param rootDir Optional root directory for storage (defaults to .jules)
 */
export function createFileStorage(rootDir?: string): FileStorage {
  return new FileStorage(rootDir);
}

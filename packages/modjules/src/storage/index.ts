export type StorageSource = 'sessions' | 'activities';

export interface QueryOptions {
  limit?: number;
  offset?: number;
  where?: Record<string, any>;
  orderBy?: string;
  order?: 'asc' | 'desc';
}

export interface StorageProvider {
  get<T>(source: StorageSource, id: string): Promise<T | null>;
  set<T>(source: StorageSource, id: string, data: T): Promise<void>;
  delete(source: StorageSource, id: string): Promise<void>;
  find<T>(source: StorageSource, options?: QueryOptions): Promise<T[]>;
}

export class MemoryStorage implements StorageProvider {
  private data: Record<StorageSource, Map<string, any>> = {
    sessions: new Map(),
    activities: new Map(),
  };

  async get<T>(source: StorageSource, id: string): Promise<T | null> {
    return (this.data[source].get(id) as T) || null;
  }

  async set<T>(source: StorageSource, id: string, data: T): Promise<void> {
    this.data[source].set(id, data);
  }

  async delete(source: StorageSource, id: string): Promise<void> {
    this.data[source].delete(id);
  }

  async find<T>(source: StorageSource, options?: QueryOptions): Promise<T[]> {
    let results = Array.from(this.data[source].values());
    if (options?.limit) {
      results = results.slice(options.offset || 0, (options.offset || 0) + options.limit);
    }
    return results as T[];
  }
}

export { FileStorage } from './file.js';

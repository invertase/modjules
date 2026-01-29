import { NodeFileStorage, NodeSessionStorage } from './node-fs.js';
import { StorageProvider, StorageSource } from './index.js';

class FileStorageProvider implements StorageProvider {
  private sessionStore: NodeSessionStorage;

  constructor(private rootDir: string) {
    this.sessionStore = new NodeSessionStorage(rootDir);
  }

  async get<T>(source: StorageSource, id: string): Promise<T | null> {
    if (source === 'sessions') {
      const result = await this.sessionStore.get(id);
      return (result?.resource as T) || null;
    } else {
      const activityStore = new NodeFileStorage(id, this.rootDir);
      const results = await activityStore.all();
      return results as T;
    }
  }

  async set<T>(source: StorageSource, id: string, data: T): Promise<void> {
    if (source === 'sessions') {
      await this.sessionStore.upsert(data as any);
    } else {
       // ...
    }
  }

  async delete(source: StorageSource, id: string): Promise<void> {
     if (source === 'sessions') {
       await this.sessionStore.delete(id);
     }
  }

  async find<T>(source: StorageSource, options?: any): Promise<T[]> {
    if (source === 'sessions') {
       return [];
    }
    return [];
  }
}

export function FileStorage(rootDir: string): StorageProvider {
  return new FileStorageProvider(rootDir);
}

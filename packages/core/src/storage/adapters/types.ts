// src/storage/adapters/types.ts
// Storage adapter interface for simplified storage access

import type { Activity, SessionResource } from '../../types.js';

/**
 * Query options for finding items in storage.
 */
export interface QueryOptions {
  /** Filter by ID (exact match) */
  id?: string;
  /** Limit the number of results */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Order by field */
  orderBy?: string;
  /** Order direction */
  order?: 'asc' | 'desc';
  /** Additional filter conditions */
  where?: Record<string, any>;
}

/**
 * Simplified storage provider interface.
 * This is a unified interface that can be implemented by various storage backends.
 */
export interface StorageProvider {
  /**
   * Retrieves an item by ID.
   * @param source The storage source ('sessions' or 'activities')
   * @param id The ID of the item
   * @returns The item if found, or null
   */
  get<T>(source: 'sessions' | 'activities', id: string): Promise<T | null>;

  /**
   * Stores an item.
   * @param source The storage source ('sessions' or 'activities')
   * @param id The ID of the item
   * @param data The data to store
   */
  set<T>(source: 'sessions' | 'activities', id: string, data: T): Promise<void>;

  /**
   * Deletes an item.
   * @param source The storage source ('sessions' | 'activities')
   * @param id The ID of the item to delete
   */
  delete(source: 'sessions' | 'activities', id: string): Promise<void>;

  /**
   * Finds items matching the query options.
   * @param source The storage source ('sessions' | 'activities')
   * @param options Query options
   * @returns Array of matching items
   */
  find<T>(source: 'sessions' | 'activities', options?: QueryOptions): Promise<T[]>;
}

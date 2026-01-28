// src/client/index.ts
// Client SDK for browser/client-side usage

import type {
  SessionConfig,
  SessionResource,
  SessionClient,
  Activity,
  ListSessionsOptions,
  ListSessionsResponse,
} from '../types.js';
import type { StorageProvider } from '../storage/adapters/types.js';
import { IndexedDBStorage, createIndexedDBStorage } from './storage/indexeddb.js';
import { LocalStorageAdapter, createLocalStorageAdapter } from './storage/localstorage.js';

/**
 * Cache configuration options.
 */
export interface CacheOptions {
  /** Whether to skip cache entirely */
  skip?: boolean;
  /** Freshness window in seconds (data is considered fresh within this time) */
  staleTime?: number;
  /** Maximum age in seconds before garbage collection */
  maxAge?: number;
  /** Whether to revalidate in the background if stale */
  revalidate?: boolean;
}

/**
 * Session options that can be passed to client methods.
 */
export interface SessionOptions {
  /** Cache configuration */
  cache?: boolean | CacheOptions;
}

/**
 * Configuration for creating a Jules client.
 */
export interface JulesClientOptions {
  /** Base URL of the Jules API server */
  baseUrl: string;
  /** Function to get authentication token */
  getAuthToken?: () => Promise<string> | string;
  /** Storage adapter for client-side caching */
  storage?: StorageProvider;
  /** Default cache configuration */
  defaultCache?: CacheOptions;
}

/**
 * Client-side Jules SDK that communicates via HTTP.
 */
export interface JulesClient {
  /**
   * Creates a new session.
   */
  session(
    config: SessionConfig,
    options?: SessionOptions,
  ): Promise<SessionClient>;

  /**
   * Gets an existing session by ID.
   */
  getSession(id: string, options?: SessionOptions): Promise<SessionClient>;

  /**
   * Lists sessions.
   */
  listSessions(
    options?: ListSessionsOptions & SessionOptions,
  ): Promise<ListSessionsResponse>;

  /**
   * Sends a message to a session.
   */
  sendMessage(
    sessionId: string,
    prompt: string,
    options?: SessionOptions,
  ): Promise<void>;

  /**
   * Approves a plan for a session.
   */
  approvePlan(sessionId: string, options?: SessionOptions): Promise<void>;

  /**
   * Gets activities for a session.
   */
  getActivities(
    sessionId: string,
    options?: SessionOptions,
  ): Promise<Activity[]>;

  /**
   * Streams activities for a session (SSE).
   */
  streamActivities(
    sessionId: string,
    options?: SessionOptions,
  ): AsyncIterable<Activity>;
}

/**
 * Creates a Jules client instance for browser/client-side usage.
 *
 * @param options Configuration options
 * @returns Jules client instance
 *
 * @example
 * ```typescript
 * import { createJulesClient } from 'modjules/client';
 * import { IndexedDBStorage } from 'modjules/client';
 *
 * const client = createJulesClient({
 *   baseUrl: 'http://localhost:3000',
 *   getAuthToken: async () => {
 *     // Get auth token from your auth system
 *     return await getFirebaseIdToken();
 *   },
 *   storage: IndexedDBStorage({ database: 'Jules', version: 1 }),
 * });
 *
 * const session = await client.session({ prompt: 'Fix the bug' });
 * ```
 */
export function createJulesClient(
  options: JulesClientOptions,
): JulesClient {
  const {
    baseUrl,
    getAuthToken,
    storage,
    defaultCache = {
      staleTime: 60, // 1 minute
      maxAge: 3600, // 1 hour
      revalidate: true,
    },
  } = options;

  // Normalize baseUrl (remove trailing slash)
  const normalizedBaseUrl = baseUrl.replace(/\/$/, '');

  /**
   * Makes an HTTP request to the Jules API.
   */
  async function request<T>(
    path: string,
    options: RequestInit = {},
    cacheOptions?: SessionOptions['cache'],
  ): Promise<T> {
    const url = `${normalizedBaseUrl}${path}`;
    const headers = new Headers(options.headers);

    // Add auth token if available
    if (getAuthToken) {
      const token = await getAuthToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    // Check cache if enabled
    if (storage && cacheOptions !== false) {
      const cacheConfig =
        typeof cacheOptions === 'object' ? cacheOptions : defaultCache;
      if (cacheConfig && !cacheConfig.skip) {
        const cached = await storage.get<{ data: T; timestamp: number }>(
          'sessions',
          `cache:${path}`,
        );
        if (cached) {
          const age = (Date.now() - cached.timestamp) / 1000;
          const isFresh = !cacheConfig.staleTime || age < cacheConfig.staleTime;
          if (isFresh) {
            return cached.data;
          }
          // If stale and revalidate is enabled, fetch in background
          if (cacheConfig.revalidate && !isFresh) {
            // Fire and forget background revalidation
            request<T>(path, options, { skip: true }).then((data) => {
              storage.set('sessions', `cache:${path}`, {
                data,
                timestamp: Date.now(),
              });
            });
            // Return stale data immediately
            return cached.data;
          }
        }
      }
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    const data = await response.json();

    // Cache the response if enabled
    if (storage && cacheOptions !== false) {
      const cacheConfig =
        typeof cacheOptions === 'object' ? cacheOptions : defaultCache;
      if (cacheConfig && !cacheConfig.skip) {
        await storage.set('sessions', `cache:${path}`, {
          data,
          timestamp: Date.now(),
        });
      }
    }

    return data;
  }

  /**
   * Creates a session client proxy.
   */
  function createSessionClient(sessionId: string): SessionClient {
    return {
      async info(): Promise<SessionResource> {
        const response = await request<{ session: SessionResource }>(
          `/sessions/${sessionId}`,
          { method: 'GET' },
        );
        return response.session;
      },
      async send(prompt: string): Promise<void> {
        await request(
          `/sessions/${sessionId}/sendMessage`,
          {
            method: 'POST',
            body: JSON.stringify({ prompt }),
            headers: { 'Content-Type': 'application/json' },
          },
        );
      },
      async approve(): Promise<void> {
        await request(`/sessions/${sessionId}/approvePlan`, {
          method: 'POST',
        });
      },
      async *history(): AsyncIterable<Activity> {
        const response = await request<{ activities: Activity[] }>(
          `/sessions/${sessionId}/activities`,
          { method: 'GET' },
        );
        for (const activity of response.activities) {
          yield activity;
        }
      },
      async *stream(): AsyncIterable<Activity> {
        // For SSE, we need to handle streaming differently
        const url = `${normalizedBaseUrl}/sessions/${sessionId}/stream`;
        const headers = new Headers();
        if (getAuthToken) {
          const token = await getAuthToken();
          if (token) {
            headers.set('Authorization', `Bearer ${token}`);
          }
        }

        const response = await fetch(url, {
          method: 'GET',
          headers,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No response body');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.activity) {
                  yield data.activity;
                }
              } catch (e) {
                // Ignore parse errors
              }
            }
          }
        }
      },
    };
  }

  return {
    async session(
      config: SessionConfig,
      options?: SessionOptions,
    ): Promise<SessionClient> {
      const response = await request<{ session: SessionResource }>(
        '/sessions',
        {
          method: 'POST',
          body: JSON.stringify(config),
          headers: { 'Content-Type': 'application/json' },
        },
        options?.cache,
      );
      return createSessionClient(response.session.id);
    },

    async getSession(
      id: string,
      options?: SessionOptions,
    ): Promise<SessionClient> {
      await request<{ session: SessionResource }>(
        `/sessions/${id}`,
        { method: 'GET' },
        options?.cache,
      );
      return createSessionClient(id);
    },

    async listSessions(
      options?: ListSessionsOptions & SessionOptions,
    ): Promise<ListSessionsResponse> {
      const { cache, ...listOptions } = options || {};
      const queryParams = new URLSearchParams();
      if (listOptions?.pageSize) {
        queryParams.set('pageSize', listOptions.pageSize.toString());
      }
      if (listOptions?.pageToken) {
        queryParams.set('pageToken', listOptions.pageToken);
      }
      const query = queryParams.toString();
      const path = `/sessions${query ? `?${query}` : ''}`;
      return request<ListSessionsResponse>(path, { method: 'GET' }, cache);
    },

    async sendMessage(
      sessionId: string,
      prompt: string,
      options?: SessionOptions,
    ): Promise<void> {
      await request(
        `/sessions/${sessionId}/sendMessage`,
        {
          method: 'POST',
          body: JSON.stringify({ prompt }),
          headers: { 'Content-Type': 'application/json' },
        },
        options?.cache,
      );
    },

    async approvePlan(
      sessionId: string,
      options?: SessionOptions,
    ): Promise<void> {
      await request(
        `/sessions/${sessionId}/approvePlan`,
        { method: 'POST' },
        options?.cache,
      );
    },

    async getActivities(
      sessionId: string,
      options?: SessionOptions,
    ): Promise<Activity[]> {
      const response = await request<{ activities: Activity[] }>(
        `/sessions/${sessionId}/activities`,
        { method: 'GET' },
        options?.cache,
      );
      return response.activities;
    },

    async *streamActivities(
      sessionId: string,
      options?: SessionOptions,
    ): AsyncIterable<Activity> {
      const session = createSessionClient(sessionId);
      yield* session.stream();
    },
  };
}

// Export storage adapters
export { IndexedDBStorage, createIndexedDBStorage } from './storage/indexeddb.js';
export { LocalStorageAdapter, createLocalStorageAdapter } from './storage/localstorage.js';
export { withCache } from './storage/cache.js';
export type { StorageProvider } from '../storage/adapters/types.js';
export type { CacheOptions, SessionOptions, JulesClientOptions } from './index.js';
export type { CacheConfig } from './storage/cache.js';

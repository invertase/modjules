// src/ui/react/index.ts
// React hooks and provider for Jules client

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  JulesClient,
  JulesClientOptions,
  SessionOptions,
} from '../../client/index.js';
import {
  createJulesClient,
  type SessionConfig,
} from '../../client/index.js';

/**
 * Context for Jules client instance.
 */
const JulesClientContext = createContext<JulesClient | null>(null);

/**
 * Provider component that makes the Jules client available to child components.
 *
 * @example
 * ```typescript
 * import { JulesClientProvider, createJulesClient } from 'modjules/react';
 *
 * const julesClient = createJulesClient({
 *   baseUrl: 'http://localhost:3000',
 *   getAuthToken: async () => await getFirebaseIdToken(),
 * });
 *
 * function App() {
 *   return (
 *     <JulesClientProvider value={julesClient}>
 *       <YourComponents />
 *     </JulesClientProvider>
 *   );
 * }
 * ```
 */
export function JulesClientProvider({
  value,
  children,
}: {
  value: JulesClient;
  children: React.ReactNode;
}) {
  return (
    <JulesClientContext.Provider value={value}>
      {children}
    </JulesClientContext.Provider>
  );
}

/**
 * Hook to access the Jules client from context.
 * Must be used within a JulesClientProvider.
 *
 * @throws Error if used outside of JulesClientProvider
 */
export function useJulesClient(): JulesClient {
  const client = useContext(JulesClientContext);
  if (!client) {
    throw new Error(
      'useJulesClient must be used within a JulesClientProvider',
    );
  }
  return client;
}

/**
 * State for a session hook.
 */
export interface UseSessionState {
  /** Session data */
  data: any | null;
  /** Loading state */
  loading: boolean;
  /** Error state */
  error: Error | null;
  /** Function to refetch the session */
  refetch: () => Promise<void>;
}

/**
 * Hook to fetch and manage a session by ID.
 *
 * @param sessionId The session ID
 * @param options Session options including cache configuration
 * @returns Session state with data, loading, error, and refetch function
 *
 * @example
 * ```typescript
 * function SessionView({ sessionId }: { sessionId: string }) {
 *   const { data, loading, error, refetch } = useSession(sessionId);
 *
 *   if (loading) return <div>Loading...</div>;
 *   if (error) return <div>Error: {error.message}</div>;
 *   if (!data) return <div>No session found</div>;
 *
 *   return (
 *     <div>
 *       <h1>{data.title}</h1>
 *       <button onClick={() => refetch()}>Refresh</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useSession(
  sessionId: string | null | undefined,
  options?: SessionOptions,
): UseSessionState {
  const client = useJulesClient();
  const [state, setState] = useState<UseSessionState>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const fetchSession = useCallback(async () => {
    if (!sessionId) {
      setState({ data: null, loading: false, error: null, refetch: async () => {} });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const session = await client.getSession(sessionId, options);
      const info = await session.info();
      setState({
        data: info,
        loading: false,
        error: null,
        refetch: fetchSession,
      });
    } catch (error) {
      setState({
        data: null,
        loading: false,
        error: error as Error,
        refetch: fetchSession,
      });
    }
  }, [client, sessionId, options]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  return state;
}

/**
 * Hook to create a new session.
 *
 * @returns Object with create function and loading/error states
 *
 * @example
 * ```typescript
 * function CreateSession() {
 *   const { create, loading, error } = useCreateSession();
 *
 *   const handleCreate = async () => {
 *     const session = await create({
 *       prompt: 'Fix the bug',
 *     });
 *     console.log('Created session:', session);
 *   };
 *
 *   return (
 *     <button onClick={handleCreate} disabled={loading}>
 *       {loading ? 'Creating...' : 'Create Session'}
 *     </button>
 *   );
 * }
 * ```
 */
export function useCreateSession() {
  const client = useJulesClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const create = useCallback(
    async (config: SessionConfig, options?: SessionOptions) => {
      setLoading(true);
      setError(null);
      try {
        const session = await client.session(config, options);
        return session;
      } catch (err) {
        const error = err as Error;
        setError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  return { create, loading, error };
}

/**
 * Hook to list sessions.
 *
 * @param options List options including pagination and cache configuration
 * @returns Sessions state with data, loading, error, and refetch function
 */
export function useSessions(
  options?: Parameters<JulesClient['listSessions']>[0],
) {
  const client = useJulesClient();
  const [state, setState] = useState<{
    data: any | null;
    loading: boolean;
    error: Error | null;
    refetch: () => Promise<void>;
  }>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const fetchSessions = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const response = await client.listSessions(options);
      setState({
        data: response,
        loading: false,
        error: null,
        refetch: fetchSessions,
      });
    } catch (error) {
      setState({
        data: null,
        loading: false,
        error: error as Error,
        refetch: fetchSessions,
      });
    }
  }, [client, options]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return state;
}

/**
 * Hook to get activities for a session.
 *
 * @param sessionId The session ID
 * @param options Session options
 * @returns Activities state with data, loading, error, and refetch function
 */
export function useActivities(
  sessionId: string | null | undefined,
  options?: SessionOptions,
) {
  const client = useJulesClient();
  const [state, setState] = useState<{
    data: any[] | null;
    loading: boolean;
    error: Error | null;
    refetch: () => Promise<void>;
  }>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {},
  });

  const fetchActivities = useCallback(async () => {
    if (!sessionId) {
      setState({ data: null, loading: false, error: null, refetch: async () => {} });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const activities = await client.getActivities(sessionId, options);
      setState({
        data: activities,
        loading: false,
        error: null,
        refetch: fetchActivities,
      });
    } catch (error) {
      setState({
        data: null,
        loading: false,
        error: error as Error,
        refetch: fetchActivities,
      });
    }
  }, [client, sessionId, options]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  return state;
}

// Re-export createJulesClient for convenience
export { createJulesClient };
export type { JulesClientOptions, SessionOptions } from '../../client/index.js';
export type { SessionConfig } from '../../types.js';

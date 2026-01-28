// src/ui/tanstack-query-react/index.ts
// TanStack Query integration for Jules client

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useJulesClient } from '../react/index.js';
import type { SessionConfig, SessionOptions } from '../../client/index.js';

/**
 * Hook to fetch a session using TanStack Query.
 *
 * @param sessionId The session ID
 * @param options Session options including cache configuration
 * @returns TanStack Query result
 *
 * @example
 * ```typescript
 * import { useSession } from 'modjules/tanstack-query-react';
 *
 * function SessionView({ sessionId }: { sessionId: string }) {
 *   const { data, isLoading, error, refetch } = useSession(sessionId);
 *
 *   if (isLoading) return <div>Loading...</div>;
 *   if (error) return <div>Error: {error.message}</div>;
 *
 *   return <div>{data?.title}</div>;
 * }
 * ```
 */
export function useSession(
  sessionId: string | null | undefined,
  options?: SessionOptions,
) {
  const client = useJulesClient();

  return useQuery({
    queryKey: ['jules', 'session', sessionId, options],
    queryFn: async () => {
      if (!sessionId) return null;
      const session = await client.getSession(sessionId, options);
      return await session.info();
    },
    enabled: !!sessionId,
    staleTime: options?.cache
      ? typeof options.cache === 'object' && options.cache.staleTime
        ? options.cache.staleTime * 1000
        : 60000
      : undefined,
  });
}

/**
 * Hook to list sessions using TanStack Query.
 *
 * @param options List options including pagination and cache configuration
 * @returns TanStack Query result
 */
export function useSessions(
  options?: Parameters<ReturnType<typeof useJulesClient>['listSessions']>[0],
) {
  const client = useJulesClient();

  return useQuery({
    queryKey: ['jules', 'sessions', options],
    queryFn: () => client.listSessions(options),
    staleTime: options?.cache
      ? typeof options.cache === 'object' && options.cache.staleTime
        ? options.cache.staleTime * 1000
        : 60000
      : undefined,
  });
}

/**
 * Hook to get activities for a session using TanStack Query.
 *
 * @param sessionId The session ID
 * @param options Session options
 * @returns TanStack Query result
 */
export function useActivities(
  sessionId: string | null | undefined,
  options?: SessionOptions,
) {
  const client = useJulesClient();

  return useQuery({
    queryKey: ['jules', 'activities', sessionId, options],
    queryFn: async () => {
      if (!sessionId) return [];
      return await client.getActivities(sessionId, options);
    },
    enabled: !!sessionId,
    staleTime: options?.cache
      ? typeof options.cache === 'object' && options.cache.staleTime
        ? options.cache.staleTime * 1000
        : 60000
      : undefined,
  });
}

/**
 * Hook to create a session using TanStack Query mutation.
 *
 * @param options Mutation options
 * @returns TanStack Query mutation object
 *
 * @example
 * ```typescript
 * import { useCreateSession } from 'modjules/tanstack-query-react';
 *
 * function CreateSession() {
 *   const { mutate, isPending } = useCreateSession({
 *     onSuccess: (session) => {
 *       console.log('Created session:', session);
 *     },
 *   });
 *
 *   return (
 *     <button
 *       onClick={() => mutate({ prompt: 'Fix the bug' })}
 *       disabled={isPending}
 *     >
 *       Create Session
 *     </button>
 *   );
 * }
 * ```
 */
export function useCreateSession(
  options?: {
    onSuccess?: (session: any) => void;
    onError?: (error: Error) => void;
  },
) {
  const client = useJulesClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (config: SessionConfig & { options?: SessionOptions }) => {
      const { options: sessionOptions, ...sessionConfig } = config;
      const session = await client.session(sessionConfig, sessionOptions);
      return await session.info();
    },
    onSuccess: (data) => {
      // Invalidate sessions list
      queryClient.invalidateQueries({ queryKey: ['jules', 'sessions'] });
      // Set the new session in cache
      queryClient.setQueryData(['jules', 'session', data.id], data);
      options?.onSuccess?.(data);
    },
    onError: options?.onError,
  });
}

/**
 * Hook to send a message to a session using TanStack Query mutation.
 *
 * @param sessionId The session ID
 * @param options Mutation options
 * @returns TanStack Query mutation object
 */
export function useSendMessage(
  sessionId: string,
  options?: {
    onSuccess?: () => void;
    onError?: (error: Error) => void;
  },
) {
  const client = useJulesClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (prompt: string) => {
      await client.sendMessage(sessionId, prompt);
    },
    onSuccess: () => {
      // Invalidate session and activities
      queryClient.invalidateQueries({
        queryKey: ['jules', 'session', sessionId],
      });
      queryClient.invalidateQueries({
        queryKey: ['jules', 'activities', sessionId],
      });
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
}

/**
 * Hook to approve a plan for a session using TanStack Query mutation.
 *
 * @param sessionId The session ID
 * @param options Mutation options
 * @returns TanStack Query mutation object
 */
export function useApprovePlan(
  sessionId: string,
  options?: {
    onSuccess?: () => void;
    onError?: (error: Error) => void;
  },
) {
  const client = useJulesClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await client.approvePlan(sessionId);
    },
    onSuccess: () => {
      // Invalidate session and activities
      queryClient.invalidateQueries({
        queryKey: ['jules', 'session', sessionId],
      });
      queryClient.invalidateQueries({
        queryKey: ['jules', 'activities', sessionId],
      });
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
}

// Re-export React hooks for convenience
export { useJulesClient, JulesClientProvider } from '../react/index.js';
export type { SessionConfig } from '../../types.js';
export type { SessionOptions } from '../../client/index.js';

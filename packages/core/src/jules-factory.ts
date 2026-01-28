// src/jules-factory.ts
// Factory for creating enhanced Jules instances with HTTP handler and typed API

import { createEndpoint, createRouter } from 'better-call';
import { z } from 'zod';
import { JulesClientImpl } from './client.js';
import type { JulesClient, JulesOptions, SessionConfig, SessionResource } from './types.js';
import type { SessionClient } from './types.js';
import type { Platform } from './platform/types.js';
import type { StorageFactory } from './types.js';
import { SessionClientImpl } from './session.js';
import { detectPlatform } from './platform/detect.js';

/**
 * Enhanced Jules instance with HTTP handler and typed API interface.
 */
export interface JulesInstance extends JulesClient {
  /**
   * HTTP handler that accepts standard Web Request and returns Response.
   * Can be used with any framework or backend that supports Web Standards.
   */
  handler(req: Request): Promise<Response>;

  /**
   * Typed API interface for direct SDK method calls.
   * Useful for server environments that want to call SDK methods directly.
   */
  api: {
    session: {
      create(config: SessionConfig): Promise<SessionClient>;
      get(id: string): SessionClient;
      list(options?: { pageSize?: number; pageToken?: string }): Promise<{
        sessions: SessionResource[];
        nextPageToken?: string;
      }>;
    };
  };
}

/**
 * Creates an enhanced Jules instance with HTTP handler and typed API.
 *
 * @param options Configuration options for the Jules instance.
 * @param defaultStorageFactory Factory for creating storage instances.
 * @param defaultPlatform Platform-specific implementation.
 * @returns Enhanced Jules instance with handler and api methods.
 *
 * @example
 * ```typescript
 * import { createJules } from 'modjules';
 *
 * const jules = createJules({
 *   apiKey: process.env.JULES_API_KEY,
 * });
 *
 * // Use as HTTP handler
 * const response = await jules.handler(request);
 *
 * // Or use typed API directly
 * const session = await jules.api.session.create({ prompt: '...' });
 * ```
 */
export function createJules(
  options: JulesOptions = {},
  defaultStorageFactory?: StorageFactory,
  defaultPlatform?: Platform,
): JulesInstance {
  // Auto-detect platform if not provided
  const platform = defaultPlatform ?? detectPlatform();
  
  // If storage factory not provided, we'll need defaults based on platform
  // For now, require it but we can enhance this later
  if (!defaultStorageFactory) {
    throw new Error(
      'StorageFactory is required. Platform auto-detection is available, but storage must be explicitly provided.',
    );
  }

  // Create the internal Jules client
  const jules = new JulesClientImpl(options, defaultStorageFactory, platform);

  // Create typed API interface
  const api = {
    session: {
      async create(config: SessionConfig): Promise<SessionClient> {
        return jules.session(config);
      },
      get(id: string): SessionClient {
        return jules.session(id);
      },
      async list(options?: { pageSize?: number; pageToken?: string }) {
        const cursor = jules.sessions({
          pageSize: options?.pageSize,
          pageToken: options?.pageToken,
        });
        const response = await cursor;
        return {
          sessions: response.sessions,
          nextPageToken: response.nextPageToken,
        };
      },
    },
  };

  // Create HTTP endpoints using better-call
  const sessionConfigSchema = z.object({
    prompt: z.string(),
    title: z.string().optional(),
    source: z
      .object({
        github: z.string(),
        branch: z.string(),
        environmentVariablesEnabled: z.boolean().optional(),
      })
      .optional(),
    requireApproval: z.boolean().optional(),
    autoPr: z.boolean().optional(),
    ownerId: z.string().optional(),
  });

  // POST /sessions - Create session
  const createSession = createEndpoint(
    '/sessions',
    {
      method: 'POST',
      body: sessionConfigSchema,
    },
    async (ctx) => {
      const session = await jules.session(ctx.body as SessionConfig);
      const info = await session.info();
      return { session: info };
    },
  );

  // GET /sessions/:id - Get session
  const getSession = createEndpoint(
    '/sessions/:id',
    {
      method: 'GET',
    },
    async (ctx) => {
      const session = jules.session(ctx.params.id);
      const info = await session.info();
      return { session: info };
    },
  );

  // POST /sessions/:id/sendMessage - Send message
  const sendMessage = createEndpoint(
    '/sessions/:id/sendMessage',
    {
      method: 'POST',
      body: z.object({
        prompt: z.string(),
      }),
    },
    async (ctx) => {
      const session = jules.session(ctx.params.id);
      await session.send(ctx.body.prompt);
      return { success: true };
    },
  );

  // POST /sessions/:id/approvePlan - Approve plan
  const approvePlan = createEndpoint(
    '/sessions/:id/approvePlan',
    {
      method: 'POST',
    },
    async (ctx) => {
      const session = jules.session(ctx.params.id);
      await session.approve();
      return { success: true };
    },
  );

  // GET /sessions/:id/activities - List activities
  const listActivities = createEndpoint(
    '/sessions/:id/activities',
    {
      method: 'GET',
      query: z.object({
        pageSize: z.string().optional(),
        pageToken: z.string().optional(),
      }).optional(),
    },
    async (ctx) => {
      const session = jules.session(ctx.params.id);
      const activities: any[] = [];
      for await (const activity of session.history()) {
        activities.push(activity);
      }
      return { activities };
    },
  );

  // GET /sessions/:id/stream - Stream activities (SSE)
  const streamActivities = createEndpoint(
    '/sessions/:id/stream',
    {
      method: 'GET',
    },
    async (ctx) => {
      // For SSE, we need to return a streaming response
      // This is a simplified version - full SSE implementation would be more complex
      const session = jules.session(ctx.params.id);
      const activities: any[] = [];
      for await (const activity of session.stream()) {
        activities.push(activity);
        // In a real SSE implementation, we'd yield chunks here
      }
      return { activities };
    },
  );

  // GET /sessions - List sessions
  const listSessions = createEndpoint(
    '/sessions',
    {
      method: 'GET',
      query: z.object({
        pageSize: z.string().optional(),
        pageToken: z.string().optional(),
      }).optional(),
    },
    async (ctx) => {
      const cursor = jules.sessions({
        pageSize: ctx.query?.pageSize ? parseInt(ctx.query.pageSize) : undefined,
        pageToken: ctx.query?.pageToken,
      });
      const response = await cursor;
      return {
        sessions: response.sessions,
        nextPageToken: response.nextPageToken,
      };
    },
  );

  // Create router with all endpoints
  const router = createRouter([
    createSession,
    getSession,
    sendMessage,
    approvePlan,
    listActivities,
    streamActivities,
    listSessions,
  ]);

  // Create handler that adapts Request to better-call format
  const handler = async (req: Request): Promise<Response> => {
    try {
      // Extract path from URL
      const url = new URL(req.url);
      let path = url.pathname;

      // Remove leading /api/jules if present (common pattern)
      if (path.startsWith('/api/jules')) {
        path = path.slice('/api/jules'.length) || '/';
      }

      // Ensure path starts with /
      if (!path.startsWith('/')) {
        path = '/' + path;
      }

      // Create a modified request with the normalized path
      // better-call expects the pathname to match the endpoint paths
      const modifiedUrl = new URL(path + url.search, url.origin);
      const modifiedReq = new Request(modifiedUrl, {
        method: req.method,
        headers: req.headers,
        body: req.method !== 'GET' && req.method !== 'HEAD' ? req.body : undefined,
      });

      // Call the router handler
      const result = await router.handler(modifiedReq);

      // better-call should return a Response, but handle both cases
      if (result instanceof Response) {
        return result;
      }

      // Fallback: convert to JSON response
      return Response.json(result, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    } catch (error: any) {
      // Handle better-call errors
      const status = error.status || error.statusCode || 500;
      const message = error.message || 'Internal server error';

      return Response.json(
        {
          error: message,
        },
        {
          status,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
    }
  };

  // Return enhanced instance
  return Object.assign(jules, {
    handler,
    api,
  }) as JulesInstance;
}

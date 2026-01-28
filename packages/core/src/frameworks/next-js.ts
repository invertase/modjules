// src/frameworks/next-js.ts
// Next.js framework handler

import type { JulesInstance } from '../jules-factory.js';

// Type-only import - Next.js is a peer dependency
type NextRequest = Request;

/**
 * Creates Next.js route handlers for the Jules API.
 * Works with both App Router and Pages Router.
 *
 * @param jules The Jules instance from createJules()
 * @returns Next.js route handlers (GET, POST, etc.)
 *
 * @example
 * ```typescript
 * // App Router: app/api/jules/[...all]/route.ts
 * import { julesNextJsHandler } from 'modjules/next-js';
 * import { jules } from '~/jules';
 *
 * export const { GET, POST } = julesNextJsHandler(jules);
 * ```
 */
export function julesNextJsHandler(jules: JulesInstance) {
  return {
    GET: async (req: NextRequest) => {
      return jules.handler(req);
    },
    POST: async (req: NextRequest) => {
      return jules.handler(req);
    },
    PUT: async (req: NextRequest) => {
      return jules.handler(req);
    },
    DELETE: async (req: NextRequest) => {
      return jules.handler(req);
    },
    PATCH: async (req: NextRequest) => {
      return jules.handler(req);
    },
  };
}

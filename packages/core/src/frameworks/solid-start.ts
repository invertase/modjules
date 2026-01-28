// src/frameworks/solid-start.ts
// SolidStart framework handler

import type { JulesInstance } from '../jules-factory.js';

// Type-only - @solidjs/start is a peer dependency
type APIEvent = {
  request: Request;
};

/**
 * Creates a SolidStart API route handler for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @returns SolidStart route handlers
 *
 * @example
 * ```typescript
 * // routes/api/jules/[...all].ts
 * import { julesSolidStartHandler } from 'modjules/solid-start';
 * import { jules } from '~/jules';
 *
 * export const { GET, POST } = julesSolidStartHandler(jules);
 * ```
 */
export function julesSolidStartHandler(jules: JulesInstance) {
  const handler = async (event: APIEvent) => {
    const request = new Request(event.request.url, {
      method: event.request.method,
      headers: event.request.headers,
      body: event.request.body,
    });
    return jules.handler(request);
  };

  return {
    GET: handler,
    POST: handler,
    PUT: handler,
    DELETE: handler,
    PATCH: handler,
  };
}

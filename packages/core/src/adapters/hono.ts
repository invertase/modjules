// src/adapters/hono.ts
// Hono backend adapter

import type { JulesInstance } from '../jules-factory.js';

/**
 * Creates a Hono route handler for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @returns Hono handler function
 *
 * @example
 * ```typescript
 * import { Hono } from 'hono';
 * import { julesHonoHandler } from 'modjules/adapters/hono';
 * import { jules } from './jules';
 *
 * const app = new Hono();
 * app.on(['POST', 'GET'], '/api/jules/*', (c) => {
 *   return julesHonoHandler(c.req.raw, jules);
 * });
 * ```
 */
export function julesHonoHandler(
  req: Request,
  jules: JulesInstance,
): Promise<Response> {
  return jules.handler(req);
}

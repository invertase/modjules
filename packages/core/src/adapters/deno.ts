// src/adapters/deno.ts
// Deno backend adapter

import type { JulesInstance } from '../jules-factory.js';

/**
 * Creates a Deno server handler for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @returns Deno handler function
 *
 * @example
 * ```typescript
 * import { julesDenoHandler } from 'modjules/adapters/deno';
 * import { jules } from './jules';
 *
 * Deno.serve((req) => {
 *   if (req.url.pathname.startsWith('/api/jules')) {
 *     return julesDenoHandler(req, jules);
 *   }
 * });
 * ```
 */
export function julesDenoHandler(req: Request, jules: JulesInstance): Promise<Response> {
  return jules.handler(req);
}

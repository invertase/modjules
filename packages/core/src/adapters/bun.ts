// src/adapters/bun.ts
// Bun backend adapter

import type { JulesInstance } from '../jules-factory.js';

/**
 * Creates a Bun server handler for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @returns Bun handler function
 *
 * @example
 * ```typescript
 * import { julesBunHandler } from 'modjules/adapters/bun';
 * import { jules } from './jules';
 *
 * Bun.serve({
 *   routes: {
 *     '/api/jules/*': (req) => julesBunHandler(req, jules),
 *   },
 * });
 * ```
 */
export function julesBunHandler(req: Request, jules: JulesInstance): Promise<Response> {
  return jules.handler(req);
}

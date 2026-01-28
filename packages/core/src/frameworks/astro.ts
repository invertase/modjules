// src/frameworks/astro.ts
// Astro framework handler

import type { APIRoute } from 'astro';
import type { JulesInstance } from '../jules-factory.js';

/**
 * Creates an Astro API route handler for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @returns Astro API route handler
 *
 * @example
 * ```typescript
 * // api/jules/[...all].ts
 * import { julesAstroHandler } from 'modjules/astro';
 * import { jules } from '~/jules';
 *
 * export const ALL: APIRoute = (ctx) => julesAstroHandler(ctx, jules);
 * ```
 */
export function julesAstroHandler(
  ctx: Parameters<APIRoute>[0],
  jules: JulesInstance,
): Promise<Response> {
  return jules.handler(ctx.request);
}

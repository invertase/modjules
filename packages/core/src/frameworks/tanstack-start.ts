// src/frameworks/tanstack-start.ts
// TanStack Start framework handler

import type { JulesInstance } from '../jules-factory.js';

/**
 * Creates a TanStack Start route handler for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @returns TanStack Start route configuration
 *
 * @example
 * ```typescript
 * // src/routes/api/jules/$.ts
 * import { julesTanStackStartHandler } from 'modjules/tanstack-start';
 * import { createFileRoute } from '@tanstack/react-router';
 * import { jules } from '~/jules';
 *
 * export const Route = createFileRoute('/api/jules/$')(
 *   julesTanStackStartHandler(jules)
 * );
 * ```
 */
export function julesTanStackStartHandler(jules: JulesInstance) {
  return {
    loader: async ({ request }: { request: Request }) => {
      return jules.handler(request);
    },
    action: async ({ request }: { request: Request }) => {
      return jules.handler(request);
    },
  };
}

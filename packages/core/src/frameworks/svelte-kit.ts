// src/frameworks/svelte-kit.ts
// SvelteKit framework handler

import type { JulesInstance } from '../jules-factory.js';

// Type-only - @sveltejs/kit is a peer dependency
type SvelteKitEvent = {
  url: { pathname: string };
  request: Request;
};

/**
 * Creates a SvelteKit handle function for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @param options Configuration options
 * @returns SvelteKit handle function
 *
 * @example
 * ```typescript
 * // hooks.server.ts
 * import { julesSvelteKitHandler } from 'modjules/svelte-kit';
 * import { building } from '$app/environment';
 * import { jules } from '~/jules';
 *
 * export async function handle({ event, resolve }) {
 *   return julesSvelteKitHandler(jules, { event, resolve, building });
 * }
 * ```
 */
export function julesSvelteKitHandler(
  jules: JulesInstance,
  options: {
    event: SvelteKitEvent;
    resolve: (event: SvelteKitEvent) => Promise<Response>;
    building?: boolean;
  },
): Promise<Response> {
  const { event, resolve } = options;

  // Check if this is a Jules API request
  if (event.url.pathname.startsWith('/api/jules')) {
    const request = new Request(event.request.url, {
      method: event.request.method,
      headers: event.request.headers,
      body: event.request.body,
    });
    return jules.handler(request);
  }

  // Otherwise, use the default resolver
  return resolve(event);
}

// src/frameworks/nuxt.ts
// Nuxt framework handler

import type { JulesInstance } from '../jules-factory.js';

// Type-only - h3 is a peer dependency
type NuxtEvent = {
  method: string;
  node?: {
    req: {
      url?: string;
      protocol?: string;
      headers: Record<string, string | string[]>;
    };
  };
  url?: string;
  headers?: Record<string, string | string[]>;
  body?: any;
};

/**
 * Creates a Nuxt server API handler for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @returns Nuxt event handler
 *
 * @example
 * ```typescript
 * // server/api/jules/[...all].ts
 * import { julesNuxtHandler } from 'modjules/nuxt';
 * import { jules } from '~/jules';
 *
 * export default defineEventHandler((event) => {
 *   return julesNuxtHandler(event, jules);
 * });
 * ```
 */
export function julesNuxtHandler(
  event: NuxtEvent,
  jules: JulesInstance,
): Promise<Response> {
  // Convert Nuxt event to Web Request
  const url = getRequestURL(event);
  const headers = new Headers();
  for (const [key, value] of Object.entries(getRequestHeaders(event))) {
    if (value) {
      headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }
  }

  const body = getRequestBody(event);

  const request = new Request(url, {
    method: event.method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  return jules.handler(request);
}

// Helper functions (these would typically come from h3, but we'll provide fallbacks)
function getRequestURL(event: NuxtEvent): string {
  if (event.node?.req) {
    const req = event.node.req;
    return `${req.protocol || 'http'}://${req.headers.host}${req.url}`;
  }
  return event.url || '/';
}

function getRequestHeaders(event: NuxtEvent): Record<string, string | string[]> {
  if (event.node?.req?.headers) {
    return event.node.req.headers;
  }
  return event.headers || {};
}

function getRequestBody(event: NuxtEvent): any {
  return event.body;
}

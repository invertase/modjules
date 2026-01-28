// src/adapters/fastify.ts
// Fastify backend adapter

import type { JulesInstance } from '../jules-factory.js';

// Type-only - fastify is a peer dependency
type FastifyRequest = {
  method: string;
  url: string;
  protocol: string;
  hostname: string;
  headers: Record<string, string | string[]>;
  body?: any;
};

type FastifyReply = {
  status(code: number): FastifyReply;
  header(key: string, value: string): FastifyReply;
  send(body: any): void;
};

/**
 * Creates a Fastify route handler for the Jules API.
 *
 * @param jules The Jules instance from createJules()
 * @returns Fastify handler function
 *
 * @example
 * ```typescript
 * import Fastify from 'fastify';
 * import { julesFastifyHandler } from 'modjules/adapters/fastify';
 * import { jules } from './jules';
 *
 * const fastify = Fastify();
 * fastify.route({
 *   method: ['GET', 'POST'],
 *   url: '/api/jules/*',
 *   async handler(request, reply) {
 *     const response = await julesFastifyHandler(request, reply, jules);
 *     reply.send(response.body);
 *   }
 * });
 * ```
 */
export async function julesFastifyHandler(
  request: FastifyRequest,
  reply: FastifyReply,
  jules: JulesInstance,
): Promise<void> {
  // Convert Fastify request to Web Request
  const url = `${request.protocol}://${request.hostname}${request.url}`;
  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    if (value) {
      headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }
  }

  const body = request.method !== 'GET' && request.method !== 'HEAD' ? JSON.stringify(request.body) : undefined;

  const webRequest = new Request(url, {
    method: request.method,
    headers,
    body,
  });

  const response = await jules.handler(webRequest);
  const responseBody = await response.text();

  reply.status(response.status);
  response.headers.forEach((value, key) => {
    reply.header(key, value);
  });
  reply.send(responseBody);
}

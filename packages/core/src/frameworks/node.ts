// src/frameworks/node.ts
// Node.js utilities for converting between Node and Web Standards

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { JulesInstance } from '../jules-factory.js';

/**
 * Converts a Jules handler to a Node.js HTTP handler.
 * Useful for Express, Fastify, and other Node.js frameworks.
 *
 * @param jules The Jules instance from createJules()
 * @returns Node.js HTTP handler function
 *
 * @example
 * ```typescript
 * // Express
 * import express from 'express';
 * import { toNodeHandler } from 'modjules/node';
 * import { jules } from './jules';
 *
 * const app = express();
 * app.all('/api/jules/*', toNodeHandler(jules));
 * ```
 */
export function toNodeHandler(jules: JulesInstance) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    try {
      // Convert Node.js request to Web Request
      const url = `http://${req.headers.host}${req.url}`;
      const body =
        req.method !== 'GET' && req.method !== 'HEAD'
          ? await streamToString(req)
          : undefined;

      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (value) {
          headers.set(key, Array.isArray(value) ? value.join(', ') : value);
        }
      }

      const webRequest = new Request(url, {
        method: req.method,
        headers,
        body,
      });

      // Call Jules handler
      const response = await jules.handler(webRequest);

      // Convert Web Response to Node.js response
      res.statusCode = response.status;
      response.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });

      const responseBody = await response.text();
      res.end(responseBody);
    } catch (error: any) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: error.message || 'Internal server error' }));
    }
  };
}

/**
 * Helper to convert Node.js stream to string.
 */
function streamToString(stream: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    stream.on('error', reject);
  });
}

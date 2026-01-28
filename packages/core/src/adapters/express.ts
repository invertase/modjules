// src/adapters/express.ts
// Express backend adapter - uses toNodeHandler

import type { JulesInstance } from '../jules-factory.js';
import { toNodeHandler } from '../frameworks/node.js';

/**
 * Creates an Express route handler for the Jules API.
 * This is a convenience wrapper around toNodeHandler.
 *
 * @param jules The Jules instance from createJules()
 * @returns Express handler function
 *
 * @example
 * ```typescript
 * import express from 'express';
 * import { julesExpressHandler } from 'modjules/adapters/express';
 * import { jules } from './jules';
 *
 * const app = express();
 * app.all('/api/jules/*', julesExpressHandler(jules));
 * ```
 */
export function julesExpressHandler(jules: JulesInstance) {
  return toNodeHandler(jules);
}

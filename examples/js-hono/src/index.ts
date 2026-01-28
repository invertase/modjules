// examples/js-hono/src/index.ts
// Simple Hono app demonstrating the new Jules SDK architecture

import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createJules } from 'modjules';
import { julesHonoHandler } from 'modjules/adapters/hono';
import { MemoryStorage, MemorySessionStorage } from 'modjules/core';
import { NodePlatform } from 'modjules/core';
import { getRootDir } from 'modjules/core';

// Create Jules instance
const jules = createJules(
  {
    apiKey: process.env.JULES_API_KEY,
  },
  {
    activity: (sessionId: string) => new MemoryStorage(),
    session: () => new MemorySessionStorage(),
  },
  new NodePlatform(),
);

// Create Hono app
const app = new Hono();

// Mount Jules handler
app.on(['POST', 'GET'], '/api/jules/*', (c) => {
  return julesHonoHandler(c.req.raw, jules);
});

// Health check
app.get('/health', (c) => {
  return c.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;

console.log(`🚀 Jules Hono server running on http://localhost:${PORT}`);
console.log(`📡 Jules API available at http://localhost:${PORT}/api/jules`);

serve({
  fetch: app.fetch,
  port: Number(PORT),
});

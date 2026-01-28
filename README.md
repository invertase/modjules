# modjules

> Status: Useful tool but still experimental. Supported and moving fast to improve.

## A modular SDK and MCP server to pair with IDEs/CLIs

Agents thrive on simple actions, persistent memory, and reactive updates. `modjules` provides a tool and memory agent toolkit on top of the Jules REST API.

- **Modular Architecture:** Consumable as a pure JS SDK, a server-side proxy, or framework-specific handlers.
- **MCP Server:** Delegate tasks from Antigravity, Claude Code, Cursor, or any MCP client to Jules.
- **DX Focused:** Simple initialization, typed API, and lightweight framework integration.
- **Reactive Streams:** Converts REST polling into push-style Async Iterators for real-time progress.

## Initialization

To make Jules easier to pass around between various Frameworks & Backends, initialize the interface once:

```ts
// jules.ts
import { createJules } from 'modjules';

export const jules = createJules({
  apiKey: process.env.JULES_API_KEY,
});
```

The `jules` instance provides:
1.  `api`: Direct access to the Core SDK (e.g., `jules.api.session(...)`).
2.  `handler`: A web-standard Request/Response handler for HTTP routes.

## Frameworks

Setup Jules in your favourite meta-framework with minimal boilerplate:

### Next.js

```ts
// App Router: api/jules/[...all]/route.ts
import { julesNextJsHandler } from 'modjules/next-js';
import { jules } from '~/jules';

export const { GET, POST } = julesNextJsHandler(jules);
```

### Astro

```ts
// src/pages/api/jules/[...all].ts
import { julesAstroHandler } from 'modjules/astro';
import { jules } from '~/jules';

export const ALL = julesAstroHandler(jules);
```

### Nuxt

```ts
// server/api/jules/[...all].ts
import { julesNuxtHandler } from 'modjules/nuxt';
import { jules } from '~/jules';

export default defineEventHandler((event) => {
  return julesNuxtHandler(event, jules);
});
```

## Backends

Jules works with any standard Node or Web-based backend:

### Hono

```ts
import { Hono } from 'hono';
import { jules } from './jules';

const app = new Hono();
app.on(['POST', 'GET'], '/api/jules/*', (c) => jules.handler(c.req.raw));
```

### Express

```ts
import express from 'express';
import { toNodeHandler } from 'modjules/node';
import { jules } from './jules';

const app = express();
app.all('/api/jules/*', toNodeHandler(jules.handler));
```

## Client SDK

Communicate with your Jules proxy from the client:

```ts
// jules-client.ts
import { createJulesClient } from 'modjules/client';

export const julesClient = createJulesClient({
  baseUrl: 'http://localhost:3000/api/jules',
  getAuthToken: async () => { /* return your auth token */ },
});

// Perform operations via the proxy
const session = await julesClient.session({ prompt: '...' });
```

### React Hooks

```ts
import { createJulesClient } from 'modjules/react';

export const julesClient = createJulesClient({ ... });

function SessionView({ id }) {
  const { data, loading, error } = julesClient.useSession(id);

  if (loading) return <div>Loading...</div>;
  return <div>Session: {data.title}</div>;
}
```

## Core SDK (Pure JS)

If you want to use the pure SDK without the proxy/handler layer:

```ts
import { Jules } from 'modjules/core';

const sdk = new Jules({ apiKey: '...' });
const session = await sdk.session({ prompt: '...' });
```

## Platforms & Storage

Jules automatically detects your environment (Node, Bun, Deno, Browser) and provides flexible storage adapters:

```ts
import { MemoryStorage, FileStorage } from 'modjules/storage';

const jules = new Jules({
  storage: FileStorage('./cache'),
});
```

## Installation

```bash
npm i modjules
```

## License

ISC

# Getting Started

This guide will get you from zero to your first running `modjules` session.

## Installation

First, install the SDK and set your API key.

```bash
npm install modjules
export JULES_API_KEY=<your-api-key>
```

## Initialization

The easiest way to use modjules is via the pre-initialized `jules` object.

```typescript
import { jules } from 'modjules';
```

For more control, or when building a proxy for your frontend, use `createJules`:

```typescript
import { createJules } from 'modjules';

const jules = createJules({
  apiKey: process.env.JULES_API_KEY,
});

// Access the SDK instance
const sdk = jules.api;

// Plug the handler into your backend
export const POST = (req) => jules.handler(req);
```

## Your First Session

Create a file named `index.ts` and add the following code. This example starts a new session to refactor some code in a GitHub repository and streams the progress to your console.

```typescript
// index.ts
import { jules } from 'modjules';

const session = await jules.session({
  prompt: 'Refactor the main entry point to be more modular.',
  source: { github: 'your-org/your-repo', branch: 'main' },
});

console.log(`[START] Session ${session.id} started.`);

for await (const activity of session.stream()) {
  if (activity.type === 'progressUpdated') {
    console.log(`[BUSY] ${activity.title}`);
  }
}

const result = await session.result();
console.log(`[DONE] Session finished with state: ${result.state}`);
```

Run it from your terminal: `npx tsx index.ts`.

## Discovering Available Codebases

Before an automated system can start a task, it often needs to know what codebases (or "Sources") it can work on. `jules.sources()` lets you list all repositories connected to your API key.

```typescript
// find-sources.ts
import { jules } from 'modjules';

console.log('Available GitHub Repositories:');

for await (const source of jules.sources()) {
  if (source.type === 'githubRepo') {
    const { owner, repo } = source.githubRepo;
    console.log(`- ${owner}/${repo}`);
  }
}
```

You can also fetch a specific source if you know its name.

```typescript
const myRepo = await jules.sources.get({ github: 'your-org/your-repo' });
```

This is a critical first step for any orchestration script. You can use it to find a target repository before creating a session to work on it.

## Three Ways to Use modjules

Now that you've seen the basics, it's important to understand the different ways to use the modular SDK.

### 1. Pure SDK (`modjules/core`)

Best for server-side scripts or CLI tools where you have direct access to API keys.

```typescript
import { Jules } from 'modjules/core';
const sdk = new Jules({ apiKey: '...' });
```

### 2. Framework Handlers (`modjules/next-js`, `modjules/astro`, etc.)

Best for building applications with meta-frameworks where you want to proxy Jules requests through your own backend.

```typescript
import { julesNextJsHandler } from 'modjules/next-js';
import { jules } from '~/jules';

export const { GET, POST } = julesNextJsHandler(jules);
```

### 3. Client SDK (`modjules/client`, `modjules/react`)

Best for the frontend of your application, communicating via your Jules proxy.

```typescript
import { createJulesClient } from 'modjules/client';
const client = createJulesClient({ baseUrl: '/api/jules' });
```

**[Dive deeper into Automated Runs &raquo;](./automated-runs.md)**
**[Dive deeper into Interactive Sessions &raquo;](./interactive-sessions.md)**

# Jules Hono Example

A simple Hono server demonstrating the new Jules SDK architecture.

## Setup

1. Install dependencies:
```bash
bun install
```

2. Set environment variables:
```bash
export JULES_API_KEY=your_api_key_here
```

3. Run the server:
```bash
bun run dev
```

## Usage

The server exposes the Jules API at `/api/jules/*`. You can use it with the client SDK:

```typescript
import { createJulesClient } from 'modjules/client';

const client = createJulesClient({
  baseUrl: 'http://localhost:3000',
});

const session = await client.session({
  prompt: 'Fix the bug',
});
```

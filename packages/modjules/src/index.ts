import { createEndpoint, createRouter } from 'better-call';
import { Jules, connect } from './core/index.js';
import type { JulesOptions } from './core/types.js';
import { z } from 'zod';

export { connect, Jules };
export { ChangeSetArtifact, BashArtifact, parseUnidiff } from './core/index.js';
export const jules = connect();

export function createJules(options: JulesOptions = {}) {
  const sdk = new Jules(options);

  const session = createEndpoint('/session', {
    method: 'POST',
    body: z.union([z.string(), z.any()]),
  }, async (ctx) => {
    const s = await sdk.session(ctx.body as any);
    return s.info();
  });

  const run = createEndpoint('/run', {
    method: 'POST',
    body: z.any(),
  }, async (ctx) => {
    const r = await sdk.run(ctx.body);
    return { id: r.id };
  });

  const ask = createEndpoint('/session/:id/ask', {
    method: 'POST',
    body: z.object({ message: z.string() }),
  }, async (ctx) => {
    const s = sdk.session(ctx.params.id);
    return s.ask(ctx.body.message);
  });

  const approve = createEndpoint('/session/:id/approve', {
    method: 'POST',
  }, async (ctx) => {
    const s = sdk.session(ctx.params.id);
    return s.approve();
  });

  const router = createRouter({
    session,
    run,
    ask,
    approve,
  });

  return {
    api: sdk,
    handler: router.handler,
  };
}

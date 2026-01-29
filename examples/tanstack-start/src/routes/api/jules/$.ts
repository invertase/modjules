import { createJules } from 'modjules';
import { julesTanStackStartHandler } from 'modjules/tanstack-start';
import { createFileRoute } from '@tanstack/react-router';

const jules = createJules({
  apiKey: process.env.JULES_API_KEY,
});

export const Route = createFileRoute('/api/jules/$')(julesTanStackStartHandler(jules));

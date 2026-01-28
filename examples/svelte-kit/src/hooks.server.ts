import { createJules } from 'modjules';
import { julesSvelteKitHandler } from 'modjules/svelte-kit';

const jules = createJules({
  apiKey: process.env.JULES_API_KEY,
});

export async function handle({ event, resolve }) {
  return julesSvelteKitHandler(jules, { event, resolve });
}

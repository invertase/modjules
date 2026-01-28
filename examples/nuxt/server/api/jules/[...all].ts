import { createJules } from 'modjules';
import { julesNuxtHandler } from 'modjules/nuxt';

const jules = createJules({
  apiKey: process.env.JULES_API_KEY,
});

export default defineEventHandler((event) => {
  return julesNuxtHandler(event, jules);
});

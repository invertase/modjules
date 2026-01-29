import { createJules } from 'modjules';
import { julesAstroHandler } from 'modjules/astro';

const jules = createJules({
  apiKey: import.meta.env.JULES_API_KEY,
});

export const ALL = julesAstroHandler(jules);

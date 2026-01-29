import { createJules } from 'modjules';
import { julesSolidStartHandler } from 'modjules/solid-start';

const jules = createJules({
  apiKey: process.env.JULES_API_KEY,
});

export const { GET, POST } = julesSolidStartHandler(jules);

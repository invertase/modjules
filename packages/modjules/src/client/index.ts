// @ts-ignore
import { createClient } from 'better-call/client';

export interface JulesClientOptions {
  baseUrl: string;
  getAuthToken?: () => Promise<string | null>;
  storage?: any;
}

export function createJulesClient(options: JulesClientOptions) {
  const api = createClient({
    baseURL: options.baseUrl,
    headers: async () => {
      const token = options.getAuthToken ? await options.getAuthToken() : null;
      return token ? { Authorization: `Bearer ${token}` } : {};
    }
  });

  return {
    session: async (configOrId: any) => {
      const response = await api('/session', {
        method: 'POST',
        body: configOrId,
      });
      return response;
    },
    run: async (config: any) => {
      return api('/run', {
        method: 'POST',
        body: config,
      });
    },
    ask: async (id: string, message: string) => {
      return api(`/session/${id}/ask`, {
        method: 'POST',
        body: { message },
      });
    },
    approve: async (id: string) => {
      return api(`/session/${id}/approve`, {
        method: 'POST',
      });
    }
  };
}

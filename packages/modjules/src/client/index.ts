// @ts-ignore - better-call/client types are present but fail to resolve under some environments/configurations
import { createClient } from 'better-call/client';
import type { SessionConfig } from '../core/types.js';

export interface JulesClientOptions {
  baseUrl: string;
  getAuthToken?: () => Promise<string | null>;
  storage?: any; // Storage implementation is still loosely defined in spec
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
    session: async (configOrId: string | SessionConfig) => {
      const response = await api('/session', {
        method: 'POST',
        body: configOrId,
      });
      return response;
    },
    run: async (config: SessionConfig) => {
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

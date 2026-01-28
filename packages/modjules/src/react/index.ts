import React, { createContext, useContext, useState, useEffect } from 'react';
import { createJulesClient as createBaseClient, JulesClientOptions } from '../client/index.js';

const JulesContext = createContext<any>(null);

export function JulesClientProvider({ value, children }: { value: any, children: React.ReactNode }) {
  return React.createElement(JulesContext.Provider, { value }, children);
}

export function useJulesClient() {
  const context = useContext(JulesContext);
  if (!context) {
    throw new Error('useJulesClient must be used within a JulesClientProvider');
  }
  return context;
}

export function createJulesClient(options: JulesClientOptions) {
  const client = createBaseClient(options);

  return {
    ...client,
    useSession: (id: string) => {
      const [session, setSession] = useState<any>(null);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState<any>(null);

      useEffect(() => {
        if (!id) return;
        setLoading(true);
        client.session(id)
          .then(setSession)
          .catch(setError)
          .finally(() => setLoading(false));
      }, [id]);

      return { data: session, loading, error };
    }
  };
}

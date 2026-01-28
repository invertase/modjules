// src/index.ts
import { JulesClientImpl } from './client.js';
import { NodeFileStorage, NodeSessionStorage } from './storage/node-fs.js';
import { NodePlatform } from './platform/node.js';
import { JulesClient, JulesOptions, StorageFactory } from './types.js';
import { getRootDir } from './storage/root.js';
import { createJules, type JulesInstance } from './jules-factory.js';
import { detectPlatform } from './platform/detect.js';

// Define defaults for the Node.js environment
const defaultPlatform = new NodePlatform();
const defaultStorageFactory: StorageFactory = {
  activity: (sessionId: string) => new NodeFileStorage(sessionId, getRootDir()),
  session: () => new NodeSessionStorage(getRootDir()),
};

/**
 * Creates an enhanced Jules instance with HTTP handler and typed API.
 * This is the recommended way to create a Jules instance.
 *
 * @param options Configuration options for the Jules instance.
 * @returns Enhanced Jules instance with handler and api methods.
 *
 * @example
 * ```typescript
 * import { createJules } from 'modjules';
 *
 * const jules = createJules({
 *   apiKey: process.env.JULES_API_KEY,
 * });
 *
 * // Use as HTTP handler
 * const response = await jules.handler(request);
 *
 * // Or use typed API directly
 * const session = await jules.api.session.create({ prompt: '...' });
 * ```
 */
export function createJulesInstance(
  options: JulesOptions = {},
  storageFactory?: StorageFactory,
  platform?: import('./platform/types.js').Platform,
): JulesInstance {
  return createJules(
    options,
    storageFactory ?? defaultStorageFactory,
    platform ?? defaultPlatform,
  );
}

// Re-export for convenience
export { createJulesInstance as createJules };

/**
 * Connects to the Jules service using Node.js defaults (File System, Native Crypto).
 * Acts as a factory method for creating a new client instance.
 *
 * @deprecated Use `createJules()` instead for enhanced functionality with HTTP handler and typed API.
 * @param options Configuration options for the client.
 * @returns A new JulesClient instance.
 */
export function connect(options: JulesOptions = {}): JulesClient {
  if (typeof process !== 'undefined' && process.env) {
    console.warn(
      '[modjules] `connect()` is deprecated. Use `createJules()` instead for enhanced functionality with HTTP handler and typed API.',
    );
  }
  return new JulesClientImpl(options, defaultStorageFactory, defaultPlatform);
}

/**
 * The main entry point for the Jules SDK.
 * This is a pre-initialized client that can be used immediately with default settings
 * (e.g., reading API keys from environment variables).
 *
 * @deprecated Use `createJules()` instead for enhanced functionality with HTTP handler and typed API.
 *
 * @example
 * import { jules } from 'modjules';
 * const session = await jules.session({ ... });
 */
export const jules: JulesClient = (() => {
  if (typeof process !== 'undefined' && process.env) {
    console.warn(
      '[modjules] Default `jules` export is deprecated. Use `createJules()` instead for enhanced functionality with HTTP handler and typed API.',
    );
  }
  return connect();
})();

// Re-export all the types for convenience
export * from './errors.js';
export type {
  Activity,
  ActivityAgentMessaged,
  ActivityPlanApproved,
  ActivityPlanGenerated,
  ActivityProgressUpdated,
  ActivitySummary,
  ActivitySessionCompleted,
  ActivitySessionFailed,
  ActivityUserMessaged,
  Artifact,
  AutomatedSession,
  ChangeSet,
  GitHubRepo,
  GitPatch,
  JulesClient,
  JulesOptions,
  LightweightActivity,
  LightweightArtifact,
  MediaArtifact,
  Outcome,
  ParsedChangeSet,
  ParsedFile,
  Plan,
  PlanStep,
  PullRequest,
  SessionClient,
  SessionConfig,
  SessionOutput,
  SessionResource,
  SessionState,
  Source,
  SourceContext,
  SourceInput,
  SourceManager,
  StrippedMediaArtifact,
  JulesQuery,
  JulesDomain,
  SyncDepth,
} from './types.js';

// Re-export schema and validation for MCP and other consumers
export {
  SESSION_SCHEMA,
  ACTIVITY_SCHEMA,
  FILTER_OP_SCHEMA,
  PROJECTION_SCHEMA,
  getSchema,
  getAllSchemas,
  generateTypeDefinition,
  generateMarkdownDocs,
} from './query/schema.js';
export type { FieldMeta, DomainSchema, QueryExample } from './query/schema.js';
export { validateQuery, formatValidationResult } from './query/validate.js';
export type {
  ValidationError,
  ValidationWarning,
  ValidationResult,
  ValidationErrorCode,
} from './query/validate.js';

export { SessionCursor } from './sessions.js';
export type { ListSessionsOptions, ListSessionsResponse } from './sessions.js';

// Activity utilities
export { toSummary } from './activity/summary.js';

// Internal exports for @modjules/server package
export { JulesClientImpl } from './client.js';
export { MemoryStorage, MemorySessionStorage } from './storage/memory.js';
export { WebPlatform } from './platform/web.js';
export { NodePlatform } from './platform/node.js';
export { BunPlatform } from './platform/bun.js';
export { DenoPlatform } from './platform/deno.js';
export { detectPlatform } from './platform/detect.js';
export type { Platform } from './platform/types.js';
export type { StorageFactory } from './types.js';

// Export factory and instance types
export type { JulesInstance } from './jules-factory.js';

// Export storage adapters
export type { StorageProvider, QueryOptions } from './storage/adapters/index.js';
export { FileStorage, createFileStorage, MemoryStorageAdapter, createMemoryStorage } from './storage/adapters/index.js';

// Export framework handlers
export * from './frameworks/index.js';

// Export backend adapters
export * from './adapters/index.js';

// Artifact classes with helper methods
export { ChangeSetArtifact, BashArtifact, parseUnidiff } from './artifacts.js';

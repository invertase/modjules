import type { Identity, VerifyCallback } from '../auth/index.js';

export type AllowListChecker = (identity: Identity) => Promise<boolean>;
export { Identity, VerifyCallback };

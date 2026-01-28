// src/platform/detect.ts
// Platform auto-detection using std-env

import { isNode, isBun, isDeno } from 'std-env';
import { Platform } from './types.js';
import { NodePlatform } from './node.js';
import { WebPlatform } from './web.js';
import { BunPlatform } from './bun.js';
import { DenoPlatform } from './deno.js';

/**
 * Detects the current runtime environment and returns the appropriate platform implementation.
 *
 * Detection order:
 * 1. Bun (if Bun global is available)
 * 2. Deno (if Deno global is available)
 * 3. Node.js (if process is available)
 * 4. Browser (if window is available)
 * 5. Web (fallback for Edge runtimes)
 *
 * @returns Platform implementation for the detected environment.
 */
export function detectPlatform(): Platform {
  if (isBun) {
    return new BunPlatform();
  }

  if (isDeno) {
    return new DenoPlatform();
  }

  if (isNode) {
    return new NodePlatform();
  }

  // Check for browser environment manually
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    // Browser platform would need IndexedDB support
    // For now, use WebPlatform as fallback
    return new WebPlatform();
  }

  // Fallback to WebPlatform for Edge runtimes (Cloudflare Workers, etc.)
  return new WebPlatform();
}

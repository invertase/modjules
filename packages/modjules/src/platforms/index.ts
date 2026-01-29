import { isNode, isBun, isDeno, hasWindow } from 'std-env';
import { NodePlatform } from './node.js';
import { WebPlatform } from './web.js';
import type { Platform } from './types.js';

export function detectPlatform(): Platform {
  if (isNode || isBun || isDeno) {
    return new NodePlatform();
  }
  if (hasWindow) {
    return new WebPlatform();
  }
  // Default to WebPlatform for other environments
  return new WebPlatform();
}

export * from './types.js';
export { NodePlatform } from './node.js';
export { WebPlatform } from './web.js';

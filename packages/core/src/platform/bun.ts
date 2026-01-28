// src/platform/bun.ts
// Bun platform implementation

import { Platform, PlatformResponse } from './types.js';
import { WebPlatform } from './web.js';

/**
 * Bun platform implementation.
 * Bun supports most Web APIs, so we extend WebPlatform and add Bun-specific features.
 */
export class BunPlatform extends WebPlatform implements Platform {
  /**
   * Bun has native file system access via Bun.file() and Bun.write()
   * but for compatibility with the Platform interface, we can use Node-like APIs
   * since Bun supports Node.js APIs.
   */
  async saveFile(
    filepath: string,
    data: string,
    encoding: 'base64',
    activityId?: string,
  ): Promise<void> {
    // Bun supports Node.js fs APIs
    const { writeFile } = await import('node:fs/promises');
    const { Buffer } = await import('node:buffer');
    const buffer = Buffer.from(data, encoding);
    await writeFile(filepath, buffer);
  }

  getEnv(key: string): string | undefined {
    // Bun uses process.env like Node.js
    if (typeof process !== 'undefined' && process.env) {
      return process.env[key];
    }
    return undefined;
  }

  async readFile(path: string): Promise<string> {
    const { readFile } = await import('node:fs/promises');
    return readFile(path, 'utf-8');
  }

  async writeFile(path: string, content: string): Promise<void> {
    const { writeFile } = await import('node:fs/promises');
    await writeFile(path, content, 'utf-8');
  }

  async deleteFile(path: string): Promise<void> {
    const { rm } = await import('node:fs/promises');
    await rm(path, { force: true });
  }
}

// src/platform/deno.ts
// Deno platform implementation

import { Platform, PlatformResponse } from './types.js';
import { WebPlatform } from './web.js';

/**
 * Deno platform implementation.
 * Deno supports Web APIs, so we extend WebPlatform and add Deno-specific features.
 */
export class DenoPlatform extends WebPlatform implements Platform {
  /**
   * Deno has native file system access via Deno.writeFile()
   */
  async saveFile(
    filepath: string,
    data: string,
    encoding: 'base64',
    activityId?: string,
  ): Promise<void> {
    if (typeof (globalThis as any).Deno === 'undefined') {
      throw new Error('Deno global is not available');
    }

    const Deno = (globalThis as any).Deno;
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    await Deno.writeFile(filepath, bytes);
  }

  getEnv(key: string): string | undefined {
    if (typeof (globalThis as any).Deno !== 'undefined') {
      return (globalThis as any).Deno.env.get(key);
    }
    return undefined;
  }

  async readFile(path: string): Promise<string> {
    if (typeof (globalThis as any).Deno === 'undefined') {
      throw new Error('Deno global is not available');
    }

    const Deno = (globalThis as any).Deno;
    const decoder = new TextDecoder();
    const data = await Deno.readFile(path);
    return decoder.decode(data);
  }

  async writeFile(path: string, content: string): Promise<void> {
    if (typeof (globalThis as any).Deno === 'undefined') {
      throw new Error('Deno global is not available');
    }

    const Deno = (globalThis as any).Deno;
    const encoder = new TextEncoder();
    await Deno.writeFile(path, encoder.encode(content));
  }

  async deleteFile(path: string): Promise<void> {
    if (typeof (globalThis as any).Deno === 'undefined') {
      throw new Error('Deno global is not available');
    }

    const Deno = (globalThis as any).Deno;
    try {
      await Deno.remove(path);
    } catch (error: any) {
      // Ignore if file doesn't exist
      if (error.name !== 'NotFound') {
        throw error;
      }
    }
  }
}

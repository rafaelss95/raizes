import { vi } from 'vitest';
import { memoryStore } from '#tests/support/memory-store';
import { callWorker } from '#tests/support/worker-calls';

export function serveWorker(email: string): void {
  const store = memoryStore();
  vi.stubGlobal('fetch', async (path: string, options: RequestInit): Promise<Response> => {
    const { response, text } = await callWorker(store, options.method ?? 'GET', path, {
      email,
      headers: Object.fromEntries(new Headers(options.headers)),
      ...(typeof options.body === 'string' && { body: options.body }),
    });
    return new Response(text, { status: response.status });
  });
}

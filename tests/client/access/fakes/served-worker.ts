import { vi } from 'vitest';
import { memoryStore } from '#tests/support/memory-store';
import { callWorker } from '#tests/support/worker-calls';

const pending = { count: 0 };

export function pendingAnswerCount(): number {
  return pending.count;
}

export function serveWorker(email: string, store = memoryStore()): void {
  vi.stubGlobal('fetch', async (path: string, options: RequestInit): Promise<Response> => {
    pending.count += 1;
    const headers = new Headers(options.headers);
    const { body } = options;
    if (body instanceof Blob) {
      headers.set('content-length', String(body.size));
    }
    const sentText = body instanceof Blob ? await body.text() : body;
    const { response, text } = await callWorker(store, options.method ?? 'GET', path, {
      email,
      headers: Object.fromEntries(headers),
      ...(typeof sentText === 'string' && { body: sentText }),
    });
    pending.count -= 1;
    return new Response(text, { status: response.status });
  });
}

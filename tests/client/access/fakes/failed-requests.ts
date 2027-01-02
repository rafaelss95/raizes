import { vi } from 'vitest';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';

export function failRequests(): void {
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: HttpStatus.FAILURE })),
  );
}

import type { Mock } from 'vitest';
import { vi } from 'vitest';

export function serveSlowly(): SlowServer {
  const answers: ((response: Response) => void)[] = [];
  const request = vi.fn<typeof fetch>(
    () =>
      new Promise<Response>((resolve) => {
        answers.push(resolve);
      }),
  );
  vi.stubGlobal('fetch', request);
  return { answers, request };
}

type SlowServer = { answers: ((response: Response) => void)[]; request: Mock<typeof fetch> };

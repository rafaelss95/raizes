import type { Mock } from 'vitest';
import { vi } from 'vitest';

export function sentBody(request: ApiRequest): unknown {
  const body = request.mock.calls.flatMap(([, options]) => options?.body ?? []).at(-1);
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : body;
}

export function stubApi(...answers: ReadonlyArray<ApiAnswer>): ApiRequest {
  const request: ApiRequest = vi.fn<typeof fetch>();
  for (const { body, status = 200 } of answers) {
    request.mockResolvedValueOnce(new Response(body, { status }));
  }
  request.mockRejectedValue(new TypeError('The network is down.'));
  vi.stubGlobal('fetch', request);
  return request;
}

type ApiAnswer = { body: string; status?: number };

type ApiRequest = Mock<typeof fetch>;

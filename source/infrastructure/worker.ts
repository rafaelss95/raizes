import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { handleApiRequest } from '#source/infrastructure/api';
import { logFailure } from '#source/infrastructure/failure-log';
import { HttpStatus } from '#source/infrastructure/http-status';
import { failureResponse } from '#source/infrastructure/responses';

const API_PREFIX = '/api/';
const worker = {
  fetch: async (request: Request, environment: Environment): Promise<Response> => {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith(API_PREFIX)) {
      return new Response(copy.text.pageNotFound, {
        headers: { 'content-type': 'text/plain; charset=utf-8' },
        status: HttpStatus.NOT_FOUND,
      });
    }
    try {
      return await handleApiRequest(environment, request, pathname);
    } catch (error) {
      if (error instanceof RefusalError) {
        return failureResponse(error.message, error.status);
      }
      logFailure(error);
      return failureResponse(copy.text.failure, HttpStatus.FAILURE);
    }
  },
};

export default worker;

import type { JsonRecord } from '#source/infrastructure/json-values';
import { HttpStatus } from '#source/infrastructure/http-status';
import { wireFields } from '#source/infrastructure/wire-format';

export function failureResponse(message: string, status: number): Response {
  return jsonResponse({ [wireFields.failure]: message, [wireFields.isSuccessful]: false }, status);
}

function jsonResponse(body: JsonRecord, status: number = HttpStatus.SUCCESS): Response {
  return Response.json(body, {
    headers: {
      'cache-control': 'no-store',
      'content-type': 'application/json; charset=utf-8',
      'x-content-type-options': 'nosniff',
    },
    status,
  });
}

export function successResponse(body: JsonRecord): Response {
  return jsonResponse({ ...body, [wireFields.isSuccessful]: true });
}

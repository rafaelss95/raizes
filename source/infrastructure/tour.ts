import type { Environment } from '#source/infrastructure/cloudflare';
import { successResponse } from '#source/infrastructure/responses';
import { KeyPrefix } from '#source/infrastructure/wire-format';

export async function hasSeenTour(environment: Environment, email: string): Promise<boolean> {
  return (await environment.SUGESTOES.get(tourKey(email))) != null;
}

export async function markTour(environment: Environment, email: string): Promise<Response> {
  await environment.SUGESTOES.put(tourKey(email), new Date().toISOString());
  return successResponse({ hasSeenTour: true });
}

export function tourKey(email: string): string {
  return `${KeyPrefix.TOUR}${email}`;
}

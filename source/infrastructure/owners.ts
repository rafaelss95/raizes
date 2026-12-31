import type { Environment } from '#source/infrastructure/cloudflare';
import { normalizedEmail } from '#source/infrastructure/email';

const OWNER_SEPARATOR = ',';

export function isOwner(environment: Environment, email: string): boolean {
  return ownersOf(environment).includes(email);
}

export function ownersOf(environment: Environment): ReadonlyArray<string> {
  const emails = new Set<string>();
  const configured = (environment.ACCESS_ADMINISTRATORS ?? '').split(OWNER_SEPARATOR);
  for (const entry of configured) {
    const email = normalizedEmail(entry);
    if (email == null) {
      continue;
    }
    emails.add(email);
  }
  return [...emails];
}

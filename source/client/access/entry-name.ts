import type { AccessEmail } from '#source/client/access/access-client';
import { findPerson } from '#source/client/family/family-store';

export function nameOf({ email, personId }: AccessEmail): string {
  return findPerson(personId)?.name ?? email;
}

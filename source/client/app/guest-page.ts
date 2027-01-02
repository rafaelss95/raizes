import { accessProfileOrNull, isGuestProfile } from '#source/infrastructure/access-profile';

export function isGuestPage(): boolean {
  return isGuestProfile(accessProfileOrNull(document.documentElement.dataset.access));
}

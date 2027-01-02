import { isSoleAdministrator } from '#source/client/access/access-role';
import { adminBadgeTexts } from '#source/client/texts/access-role-texts';

export function badgeText(isOwnerOnly = false): string {
  return isOwnerOnly || isSoleAdministrator()
    ? adminBadgeTexts.soleAdministrator
    : adminBadgeTexts.administrators;
}

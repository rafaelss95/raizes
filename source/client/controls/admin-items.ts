import type { MenuIconName } from '#source/client/design-system/menu-icon-paths';
import { currentPermissions, currentProfile } from '#source/client/access/access-role';
import { WindowName } from '#source/client/app/open-windows';
import { adminMenuTexts } from '#source/client/texts/controls-texts';
import { isAdministratorProfile, isOwnerProfile } from '#source/infrastructure/access-profile';

const items = [
  {
    icon: 'tray',
    isShown: (): boolean => currentPermissions().canReview,
    label: adminMenuTexts.suggestions,
    windows: [WindowName.SUGGESTIONS],
  },
  {
    icon: 'checkedPage',
    isShown: (): boolean => isOwnerProfile(currentProfile()),
    label: adminMenuTexts.reviewDocument,
    windows: [WindowName.PROPOSAL],
  },
  {
    icon: 'key',
    isShown: (): boolean => isOwnerProfile(currentProfile()),
    label: adminMenuTexts.access,
    windows: [WindowName.ACCESS],
  },
  {
    icon: 'key',
    isShown: (): boolean => isAdministratorProfile(currentProfile()),
    label: adminMenuTexts.addGuest,
    windows: [WindowName.ACCESS],
  },
  {
    icon: 'eye',
    isShown: (): boolean => currentPermissions().canEdit,
    label: adminMenuTexts.alerts,
    windows: [WindowName.ALERTS],
  },
  {
    icon: 'clock',
    isShown: (): boolean => currentPermissions().canSeeHistory,
    label: adminMenuTexts.history,
    windows: [WindowName.HISTORY],
  },
  {
    icon: 'calendar',
    isShown: (): boolean => isOwnerProfile(currentProfile()),
    label: adminMenuTexts.weekSummary,
    windows: [WindowName.WEEK_SUMMARY],
  },
  {
    icon: 'wrench',
    isShown: (): boolean => isOwnerProfile(currentProfile()),
    label: adminMenuTexts.maintenance,
    windows: [WindowName.BACKUPS, WindowName.FAILURES],
  },
] as const satisfies ReadonlyArray<AdminItem>;

export function shownAdminItems(): ReadonlyArray<AdminItem> {
  return items.filter(({ isShown }) => isShown());
}

export type AdminItem = {
  icon: MenuIconName;
  isShown: () => boolean;
  label: string;
  windows: ReadonlyArray<WindowName>;
};

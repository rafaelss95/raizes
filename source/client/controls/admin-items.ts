import { currentPermissions, currentProfile } from '#source/client/access/access-role';
import { WindowName } from '#source/client/app/open-windows';
import { pageCopy } from '#source/client/texts/page-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

const items = [
  {
    drawing:
      '<path d="M3 13h5l1.500 3h5l1.500-3h5"/><path d="M5.500 5h13L21 13v5a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18v-5z"/>',
    isShown: (): boolean => currentPermissions().canReview,
    label: suggestionsTexts.received,
    windows: [WindowName.SUGGESTIONS],
  },
  {
    drawing:
      '<path d="M13.500 3H6.500A1.500 1.500 0 0 0 5 4.500v15A1.500 1.500 0 0 0 6.500 21h11a1.500 1.500 0 0 0 1.500-1.500V8.500zM13.500 3v5.500H19M8.500 14.500l2.500 2.500 4.500-5"/>',
    isShown: (): boolean => isOwnerProfile(currentProfile()),
    label: pageCopy.reviewDocument,
    windows: [WindowName.PROPOSAL],
  },
  {
    drawing:
      '<circle cx="8" cy="15.500" r="4.500"/><path d="M11.200 12.300L20 3.500M16.200 7.300l3 3"/>',
    isShown: (): boolean => isOwnerProfile(currentProfile()),
    label: pageCopy.access,
    windows: [WindowName.ACCESS],
  },
  {
    drawing:
      '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.500"/>',
    isShown: (): boolean => currentPermissions().canEdit,
    label: pageCopy.treeAlerts,
    windows: [WindowName.ALERTS],
  },
  {
    drawing: '<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 1.800"/>',
    isShown: (): boolean => currentPermissions().canSeeHistory,
    label: pageCopy.treeHistory,
    windows: [WindowName.HISTORY],
  },
  {
    drawing:
      '<rect height="15" rx="2" width="17" x="3.500" y="5"/><path d="M3.500 10h17M8 2.500v4M16 2.500v4M8 15l2.500 2.500L16 13"/>',
    isShown: (): boolean => isOwnerProfile(currentProfile()),
    label: pageCopy.weekSummary,
    windows: [WindowName.WEEK_SUMMARY],
  },
  {
    drawing:
      '<path d="M14.700 6.300a1 1 0 0 0 0 1.400l1.600 1.600a1 1 0 0 0 1.400 0l3.770-3.770a6 6 0 0 1-7.940 7.940l-6.910 6.910a2.120 2.120 0 0 1-3-3l6.910-6.910a6 6 0 0 1 7.940-7.940l-3.760 3.760z"/>',
    isShown: (): boolean => isOwnerProfile(currentProfile()),
    label: pageCopy.maintenance,
    windows: [WindowName.BACKUPS, WindowName.FAILURES],
  },
] as const satisfies ReadonlyArray<AdminItem>;

export function shownAdminItems(): ReadonlyArray<AdminItem> {
  return items.filter(({ isShown }) => isShown());
}

export type AdminItem = {
  drawing: string;
  isShown: () => boolean;
  label: string;
  windows: ReadonlyArray<WindowName>;
};

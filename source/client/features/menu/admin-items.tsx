import type { ReactNode, Ref } from 'react';
import type { AdminItem } from '#source/client/controls/admin-items';
import { currentProfile } from '#source/client/access/access-role';
import { badgeText } from '#source/client/access/admin-badge';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { chooseMenuItem } from '#source/client/controls/menu-items';
import { turnMenuTo } from '#source/client/controls/menu-page';
import { MenuPage, menuState } from '#source/client/controls/menu-state';
import { unreadCountFor, unreadWindows } from '#source/client/controls/unread-windows';
import { DropMenu } from '#source/client/design-system/drop-menu';
import { AdminLock } from '#source/client/features/common/admin-lock';
import {
  adminMenuTexts,
  attentionText,
  unreadBadgeText,
} from '#source/client/texts/controls-texts';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

export function AdminEntry({ entryRef }: AdminEntryProps): ReactNode {
  const { adminItems } = useStore(menuState);
  const [first, ...others] = adminItems;
  if (first == null) {
    return null;
  }
  return (
    <DropMenu.Group label={badgeText()} part="admin-menu">
      {others.length === 0 ? (
        <AdminRow item={first}>
          <AdminLock isOwnerOnly={isOwnerProfile(currentProfile())} />
        </AdminRow>
      ) : (
        <DropMenu.Item
          hasPage
          icon="lock"
          onPress={() => turnMenuTo(MenuPage.ADMINISTRATION)}
          part="administration"
          ref={entryRef}
          text={adminMenuTexts.title}
        >
          <UnreadCount names={adminItems.flatMap(({ windows }) => windows)} />
          <DropMenu.Forward />
        </DropMenu.Item>
      )}
    </DropMenu.Group>
  );
}

export function AdminPageItems({ backRef }: AdminPageItemsProps): ReactNode {
  const { adminItems } = useStore(menuState);
  return (
    <DropMenu.Group label={badgeText()} part="admin-page">
      <DropMenu.Item
        icon="back"
        isBack
        label={adminMenuTexts.back}
        onPress={() => turnMenuTo(MenuPage.MAIN)}
        part="administration-back"
        ref={backRef}
        text={adminMenuTexts.title}
      >
        <AdminLock />
      </DropMenu.Item>
      {adminItems.map((item) => (
        <AdminRow item={item} key={item.label} />
      ))}
    </DropMenu.Group>
  );
}

function AdminRow({ children, item }: AdminRowProps): ReactNode {
  const { windows } = item;
  useStore(unreadWindows);
  const target = windows.find((name) => unreadCountFor([name]) > 0) ?? windows.at(0) ?? '';
  return (
    <DropMenu.Item
      icon={item.icon}
      onPress={() => {
        chooseMenuItem(target);
        pageAction('seeNews')(target);
      }}
      opens={target}
      text={item.label}
    >
      <UnreadCount names={windows} />
      {children}
    </DropMenu.Item>
  );
}

function UnreadCount({ names }: UnreadCountProps): ReactNode {
  useStore(unreadWindows);
  const count = unreadCountFor(names);
  return count === 0 ? null : (
    <DropMenu.Count label={attentionText(count)}>{unreadBadgeText(count)}</DropMenu.Count>
  );
}

type AdminEntryProps = { entryRef: Ref<HTMLButtonElement> };

type AdminPageItemsProps = { backRef: Ref<HTMLButtonElement> };

type AdminRowProps = { children?: ReactNode; item: AdminItem };

type UnreadCountProps = { names: ReadonlyArray<string> };

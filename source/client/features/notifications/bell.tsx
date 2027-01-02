import type { ReactNode } from 'react';
import { WindowName } from '#source/client/app/open-windows';
import { useOpenWindows } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { CountButton } from '#source/client/design-system/count-button';
import { DropPanel } from '#source/client/design-system/drop-panel';
import { BellIcon } from '#source/client/design-system/icon';
import { ActionSide, PanelAction } from '#source/client/design-system/panel-action';
import { EmailChoice } from '#source/client/features/notifications/email-choice';
import { NewsList } from '#source/client/features/notifications/news-list';
import {
  bellStore,
  closeNews,
  readEverything,
  toggleNews,
} from '#source/client/notifications/bell-store';
import { emailNewsStore } from '#source/client/notifications/email-news';
import { commonTexts } from '#source/client/texts/common-texts';
import { unreadBadgeText } from '#source/client/texts/controls-texts';
import { bellText } from '#source/client/texts/notifications-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function Bell(): ReactNode {
  const isOpen = useOpenWindows().has(WindowName.NOTIFICATIONS);
  const { unreadCount } = useStore(bellStore);
  const { isAvailable } = useStore(emailNewsStore);
  return (
    <DropPanel
      aside={
        unreadCount === 0 ? null : (
          <PanelAction onPress={readEverything} side={ActionSide.END}>
            {pageCopy.markAllRead}
          </PanelAction>
        )
      }
      button={
        <CountButton
          count={unreadCount === 0 ? null : unreadBadgeText(unreadCount)}
          icon={BellIcon}
          isExpanded={isOpen}
          label={bellText(unreadCount)}
          onPress={toggleNews}
        />
      }
      closeLabel={commonTexts.close}
      foot={isAvailable ? <EmailChoice /> : null}
      isOpen={isOpen}
      name={WindowName.NOTIFICATIONS}
      onClose={closeNews}
      title={pageShellTexts.notifications}
    >
      <NewsList />
    </DropPanel>
  );
}

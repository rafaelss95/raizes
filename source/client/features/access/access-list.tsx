import type { ReactNode } from 'react';
import type { AccessEmail } from '#source/client/access/access-client';
import type { AccessState, AccessVisit } from '#source/client/access/access-state';
import { sortedEmails } from '#source/client/access/access-order';
import { LOG_SCREEN, PROFILES_SCREEN } from '#source/client/access/access-places';
import { goTo } from '#source/client/access/access-visit';
import { detailTexts, presenceText } from '#source/client/access/entry-moments';
import { nameOf } from '#source/client/access/entry-name';
import { SettingsList, TagLook } from '#source/client/design-system/settings-list';
import { SettingsNote, SettingsSummary } from '#source/client/design-system/settings-text';
import { accessLogTexts } from '#source/client/texts/access-log-texts';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import { accessTexts, onlineCountText, onlineNoteText } from '#source/client/texts/access-texts';
import { profileTexts } from '#source/client/texts/profile-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { ONLINE_WINDOW_IN_MINUTES } from '#source/infrastructure/online-window';

const links = [
  { screen: PROFILES_SCREEN, title: profileTexts.title },
  { screen: LOG_SCREEN, title: accessLogTexts.title },
];
const tagLooks = {
  [AccessProfile.ADMINISTRATOR]: TagLook.ACCENT,
  [AccessProfile.FAMILY]: TagLook.NAME,
  [AccessProfile.GUEST]: TagLook.NAME,
  [AccessProfile.OWNER]: TagLook.NAME,
} satisfies Record<AccessProfile, TagLook>;

export function AccessList({ left, state, visit }: AccessListProps): ReactNode {
  const emails = sortedEmails(state.emails);
  const onlineCount = emails.filter(({ isOnline }) => isOnline).length;
  if (emails.length === 0) {
    return <SettingsNote>{accessTexts.emptyList}</SettingsNote>;
  }
  return (
    <>
      <SettingsSummary
        note={onlineNoteText(ONLINE_WINDOW_IN_MINUTES)}
        presence={{ isOnline: onlineCount > 0, text: onlineCountText(onlineCount) }}
      />
      <SettingsList.Links>
        {links.map(({ screen, title }) => (
          <SettingsList.Link
            key={screen}
            onOpen={() => goTo(visit, screen)}
            shouldTakeFocus={left === screen}
          >
            {title}
          </SettingsList.Link>
        ))}
      </SettingsList.Links>
      <SettingsList.Root label={accessTexts.list}>
        {emails.map((entry) => (
          <EmailRow
            entry={entry}
            isLeft={left === entry.id}
            key={entry.id}
            onOpen={() => goTo(visit, entry.id)}
          />
        ))}
      </SettingsList.Root>
    </>
  );
}

function EmailRow({ entry, isLeft, onOpen }: EmailRowProps): ReactNode {
  const { email, isOnline, profile } = entry;
  const name = nameOf(entry);
  return (
    <SettingsList.Row
      details={detailTexts(entry)}
      onOpen={onOpen}
      presence={{ isOnline, text: presenceText(entry) }}
      shouldTakeFocus={isLeft}
      subtitle={name === email ? undefined : email}
      tag={{ look: tagLooks[profile], text: accessProfileTexts[profile] }}
      title={name}
    />
  );
}

type AccessListProps = { left: string; state: AccessState; visit: AccessVisit };

type EmailRowProps = { entry: AccessEmail; isLeft: boolean; onOpen: () => void };

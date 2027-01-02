import type { ReactNode } from 'react';
import type { AccessState } from '#source/client/access/access-state';
import { logRows } from '#source/client/access/log-rows';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { SettingsList } from '#source/client/design-system/settings-list';
import { accessLogTexts } from '#source/client/texts/access-log-texts';

export function AccessLog({ state }: AccessLogProps): ReactNode {
  const { changes, emails } = state;
  const rows = logRows(changes, new Map([...emails.values()].map((entry) => [entry.email, entry])));
  return rows.length === 0 ? (
    <EmptyState
      hint={accessLogTexts.emptyHint}
      picture={EmptyPicture.LEAF}
      title={accessLogTexts.empty}
    />
  ) : (
    <SettingsList.Root>
      {rows.map(({ moment, text, title }) => (
        <SettingsList.Change
          key={[moment, title, text].join('\n')}
          moment={moment}
          text={text}
          title={title}
        />
      ))}
    </SettingsList.Root>
  );
}

type AccessLogProps = { state: AccessState };

import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { IconComponent } from '#source/client/design-system/icon';
import type { NewsRow } from '#source/client/notifications/news-row';
import { useStore } from '#source/client/app/use-store';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { EventLine, EventLineLook } from '#source/client/design-system/event-line';
import { GrowingList } from '#source/client/design-system/growing-list';
import {
  BulbIcon,
  CalendarIcon,
  CheckIcon,
  DocumentIcon,
  EyeIcon,
  LevelsIcon,
  PersonIcon,
  UnreadIcon,
  WarningIcon,
  WritingIcon,
} from '#source/client/design-system/icon';
import { bellStore, openRow, turnMark } from '#source/client/notifications/bell-store';
import { NewsSubject } from '#source/client/notifications/news-row';
import { notificationsTexts, readButtonText } from '#source/client/texts/notifications-texts';

const icons = {
  [NewsSubject.ALERT]: EyeIcon,
  [NewsSubject.DATE]: CalendarIcon,
  [NewsSubject.DOCUMENT]: DocumentIcon,
  [NewsSubject.FAILURE]: WarningIcon,
  [NewsSubject.HYPOTHESIS]: BulbIcon,
  [NewsSubject.LEVELS]: LevelsIcon,
  [NewsSubject.PERSON]: PersonIcon,
  [NewsSubject.SUGGESTION]: WritingIcon,
} satisfies Record<NewsSubject, IconComponent>;

export function NewsList(): ReactNode {
  const { rows } = useStore(bellStore);
  const sections = useMemo(() => [newsSection(rows)], [rows]);
  return rows.length === 0 ? (
    <EmptyState
      hint={notificationsTexts.emptyHint}
      picture={EmptyPicture.BELL}
      title={notificationsTexts.empty}
    />
  ) : (
    <GrowingList sections={sections} />
  );
}

function News({ row }: NewsProps): ReactNode {
  const { createdAt, detail, isRead, moment, subject, target, title } = row;
  return (
    <EventLine.Item
      action={{
        icon: isRead ? UnreadIcon : CheckIcon,
        label: readButtonText(isRead, title),
        onPress: () => turnMark(row),
      }}
      date={createdAt}
      detail={detail}
      icon={icons[subject]}
      look={isRead ? EventLineLook.PLAIN : EventLineLook.FRESH}
      moment={moment}
      onOpen={target == null ? null : (): void => openRow(row)}
      title={title}
    />
  );
}

function newsFrame(shown: ReadonlyArray<ReactNode>): ReactNode {
  return <EventLine.Root>{shown}</EventLine.Root>;
}

function newsOf(row: NewsRow): ReactNode {
  return <News key={row.id} row={row} />;
}

function newsSection(rows: ReadonlyArray<NewsRow>): GrowingSection {
  return { frame: newsFrame, key: 'news', rows: rows.map((row) => () => newsOf(row)) };
}

type NewsProps = { row: NewsRow };

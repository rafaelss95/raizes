import type { ReactNode } from 'react';
import { useLayoutEffect } from 'react';
import type { NotificationTarget } from '#source/client/notifications/notification-store';
import type { WeekRow } from '#source/client/week-summary/week-rows';
import type { WeekSection } from '#source/client/week-summary/week-store';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { Disclosure, DisclosureLook } from '#source/client/design-system/disclosure';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { LiveRegion } from '#source/client/design-system/live-region';
import { WaitingArea } from '#source/client/design-system/loading';
import { SummaryList } from '#source/client/design-system/summary-list';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { WindowHeight } from '#source/client/design-system/window';
import { WindowMessage } from '#source/client/design-system/window-message';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { PageWindow } from '#source/client/features/common/page-window';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { otherRowsText, weekSummaryTexts } from '#source/client/texts/week-summary-texts';
import { readWeek, weekStore } from '#source/client/week-summary/week-store';

const FIRST_ROW_COUNT = 5;

export function WeekSummaryScreen({ onClose }: ScreenProps): ReactNode {
  useLayoutEffect(() => {
    readWeek().catch(ignoreFailure);
  }, []);
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      mark={<AdminBadge isOwnerOnly />}
      title={pageCopy.weekSummary}
    >
      <LiveRegion>
        <Week onLeave={onClose} />
      </LiveRegion>
    </PageWindow>
  );
}

function Rows({ onLeave, rows }: RowsProps): ReactNode {
  return (
    <SummaryList.Rows>
      {rows.map(({ createdAt, detail, id, target, title }) => (
        <SummaryList.Row
          key={id}
          notes={[detail, shortMomentText(createdAt, new Date()) ?? ''].filter(
            (note) => note.length > 0,
          )}
          onPress={target == null ? undefined : (): void => openTarget(target, onLeave)}
          title={title}
        />
      ))}
    </SummaryList.Rows>
  );
}

function Section({ onLeave, section }: SectionProps): ReactNode {
  const { absence, rows, title } = section;
  const others = rows.slice(FIRST_ROW_COUNT);
  return (
    <SummaryList.Section count={rows.length} title={title}>
      {rows.length === 0 ? (
        <SoftLine>{absence}</SoftLine>
      ) : (
        <Rows onLeave={onLeave} rows={rows.slice(0, FIRST_ROW_COUNT)} />
      )}
      {others.length === 0 ? null : (
        <Disclosure look={DisclosureLook.MORE} title={otherRowsText(others.length)}>
          <Rows onLeave={onLeave} rows={others} />
        </Disclosure>
      )}
    </SummaryList.Section>
  );
}

function SoftLine(props: SoftLineProps): ReactNode {
  return (
    <Paragraph size={TextSize.SIZE_14} tone={TextTone.SOFT}>
      {props.children}
    </Paragraph>
  );
}

function Week({ onLeave }: WeekProps): ReactNode {
  const week = useStore(weekStore);
  if (week == null) {
    return <WaitingArea text={loadingTexts.weekSummary} />;
  }
  const { failure, period, sections } = week;
  if (sections == null) {
    return (
      <WindowMessage
        retry={{
          label: suggestionsTexts.retry,
          onPress: () => {
            readWeek().catch(ignoreFailure);
          },
        }}
        text={failure}
      />
    );
  }
  return (
    <>
      <SoftLine>{period}</SoftLine>
      {sections.every(({ rows }) => rows.length === 0) ? (
        <EmptyState
          hint={weekSummaryTexts.emptyHint}
          picture={EmptyPicture.CALENDAR}
          title={weekSummaryTexts.empty}
        />
      ) : (
        sections.map((section) => (
          <Section key={section.title} onLeave={onLeave} section={section} />
        ))
      )}
    </>
  );
}

function openTarget({ name, value }: NotificationTarget, onLeave: () => void): void {
  onLeave();
  const windowName = Object.values(WindowName).find((each) => each === name);
  if (windowName == null) {
    pageAction('openPerson')(value);
  } else {
    showWindow(windowName, value);
  }
}

type RowsProps = { onLeave: () => void; rows: ReadonlyArray<WeekRow> };

type SectionProps = { onLeave: () => void; section: WeekSection };

type SoftLineProps = { children: string };

type WeekProps = { onLeave: () => void };

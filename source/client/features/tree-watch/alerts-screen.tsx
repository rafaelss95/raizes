import type { ReactNode } from 'react';
import { useLayoutEffect, useMemo } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { AlertSide, ShownAlert } from '#source/client/tree-watch/alert-types';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonRow, ButtonRowLook, ButtonSize } from '#source/client/design-system/button';
import { Disclosure, DisclosureLook } from '#source/client/design-system/disclosure';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { FactTile, FactTiles } from '#source/client/design-system/fact-tile';
import { GrowingList } from '#source/client/design-system/growing-list';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { LiveRegion } from '#source/client/design-system/live-region';
import { WaitingArea } from '#source/client/design-system/loading';
import {
  Heading,
  HeadingLevel,
  Leading,
  Paragraph,
  TextFont,
  TextSize,
  TextTone,
  Time,
} from '#source/client/design-system/typography';
import { WindowHeight } from '#source/client/design-system/window';
import { WindowMessage } from '#source/client/design-system/window-message';
import { SubjectKind } from '#source/client/family/family-types';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { PageWindow } from '#source/client/features/common/page-window';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { treeWatchTexts } from '#source/client/texts/tree-watch-texts';
import { shownSide } from '#source/client/tree-watch/alert-side';
import {
  alertsStore,
  readAlerts,
  settleAlert,
  splitAlerts,
} from '#source/client/tree-watch/alerts-store';

export function AlertsScreen({ onClose }: ScreenProps): ReactNode {
  useLayoutEffect(() => {
    readAlerts().catch(ignoreFailure);
  }, []);
  return (
    <PageWindow height={WindowHeight.STEADY} mark={<AdminBadge />} title={pageCopy.treeAlerts}>
      <LiveRegion>
        <AlertsBody onLeave={onClose} />
      </LiveRegion>
    </PageWindow>
  );
}

function AlertsBody({ onLeave }: AlertsBodyProps): ReactNode {
  const loaded = useStore(alertsStore);
  if (loaded == null) {
    return <WaitingArea text={loadingTexts.alerts} />;
  } else if (loaded.alerts == null) {
    return (
      <WindowMessage
        retry={{
          label: suggestionsTexts.retry,
          onPress: () => {
            readAlerts().catch(ignoreFailure);
          },
        }}
        text={loaded.failure}
      />
    );
  }
  const { open, settled } = splitAlerts(loaded.alerts);
  return (
    <>
      {open.length === 0 ? (
        <EmptyState
          hint={treeWatchTexts.emptyHint}
          picture={EmptyPicture.CHECK}
          title={treeWatchTexts.empty}
        />
      ) : (
        <Stack gap={Space.BROAD}>
          <Paragraph leading={Leading.READING} size={TextSize.SIZE_14} tone={TextTone.SOFT}>
            {treeWatchTexts.hint}
          </Paragraph>
          <AlertCards alerts={open} onLeave={onLeave} />
        </Stack>
      )}
      {settled.length === 0 ? null : (
        <Disclosure look={DisclosureLook.QUIET} title={treeWatchTexts.settledTitle(settled.length)}>
          <AlertCards alerts={settled} onLeave={onLeave} />
        </Disclosure>
      )}
    </>
  );
}

function AlertCard({ alert, onLeave }: AlertCardProps): ReactNode {
  const { foundAt, id, isSettled, sides, title } = alert;
  const label = isSettled ? treeWatchTexts.reopen : treeWatchTexts.settle;
  return (
    <List.Item>
      <Heading
        font={TextFont.SERIF}
        leading={Leading.SNUG}
        level={HeadingLevel.THREE}
        size={TextSize.SIZE_17}
      >
        {title}
      </Heading>
      <FactTiles>
        {sides.map((side) => (
          <Side key={`${side.kind} ${side.subject.id}`} onLeave={onLeave} side={side} />
        ))}
      </FactTiles>
      <ButtonRow look={ButtonRowLook.SPLIT}>
        <Time moment={foundAt} size={TextSize.SIZE_13} tone={TextTone.SOFT}>
          {momentNow(foundAt)}
        </Time>
        <Button
          label={`${label}: ${title}`}
          onPress={() => {
            settleAlert(id, !isSettled).catch(ignoreFailure);
          }}
          size={ButtonSize.TALL}
        >
          {label}
        </Button>
      </ButtonRow>
    </List.Item>
  );
}

function AlertCards({ alerts, onLeave }: AlertCardsProps): ReactNode {
  const sections = useMemo(() => [cardSection(alerts, onLeave)], [alerts, onLeave]);
  return <GrowingList sections={sections} />;
}

function Side({ onLeave, side }: SideProps): ReactNode {
  const { description, label, place, value } = shownSide(side);
  return (
    <FactTile
      description={description}
      label={label}
      onPress={() => openSubject(side, onLeave)}
      place={place}
      value={value}
    />
  );
}

function cardOf(alert: ShownAlert, onLeave: () => void): ReactNode {
  return <AlertCard alert={alert} key={alert.id} onLeave={onLeave} />;
}

function cardSection(alerts: ReadonlyArray<ShownAlert>, onLeave: () => void): GrowingSection {
  return {
    frame: cardsFrame,
    key: 'alerts',
    rows: alerts.map((alert) => () => cardOf(alert, onLeave)),
  };
}

function cardsFrame(cards: ReadonlyArray<ReactNode>): ReactNode {
  return <List.Root look={ListLook.CARDS}>{cards}</List.Root>;
}

function momentNow(foundAt: string): string {
  return shortMomentText(foundAt, new Date()) ?? '';
}

function openSubject({ subject: { id, kind } }: AlertSide, onLeave: () => void): void {
  switch (kind) {
    case SubjectKind.DOCUMENT:
      pageAction('openDocument')(id);
      break;
    case SubjectKind.HYPOTHESIS:
    case SubjectKind.LEVELS:
    case SubjectKind.PERSON:
      onLeave();
      pageAction('openPerson')(id);
      break;
  }
}

type AlertCardProps = { alert: ShownAlert; onLeave: () => void };

type AlertCardsProps = { alerts: ReadonlyArray<ShownAlert>; onLeave: () => void };

type AlertsBodyProps = { onLeave: () => void };

type SideProps = { onLeave: () => void; side: AlertSide };

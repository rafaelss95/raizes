import type { ReactNode } from 'react';
import { useLayoutEffect } from 'react';
import type { ListedFailure } from '#source/client/site-failures/failures-client';
import { WindowName } from '#source/client/app/open-windows';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonRow, ButtonRowLook, ButtonSize } from '#source/client/design-system/button';
import { Disclosure, DisclosureLook } from '#source/client/design-system/disclosure';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { WaitingArea } from '#source/client/design-system/loading';
import {
  Leading,
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { WindowMessage } from '#source/client/design-system/window-message';
import { MaintenanceWindow } from '#source/client/features/maintenance/maintenance-window';
import {
  copyDetails,
  failuresStore,
  lastMomentOf,
  readFailures,
  takeOut,
} from '#source/client/site-failures/failures-store';
import {
  failureLines,
  failuresTexts,
  failureSummary,
  removeLabel,
  screenText,
} from '#source/client/texts/failures-texts';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';

export function FailuresScreen(): ReactNode {
  useLayoutEffect(() => {
    readFailures().catch(ignoreFailure);
  }, []);
  return (
    <MaintenanceWindow tab={WindowName.FAILURES}>
      <FailuresBody />
    </MaintenanceWindow>
  );
}

function FailuresBody(): ReactNode {
  const { failure, failures } = useStore(failuresStore);
  if (failure != null) {
    return (
      <WindowMessage text={failure}>
        <Button
          onPress={() => {
            readFailures().catch(ignoreFailure);
          }}
        >
          {suggestionsTexts.retry}
        </Button>
      </WindowMessage>
    );
  } else if (failures == null) {
    return <WaitingArea text={loadingTexts.failures} />;
  } else if (failures.length === 0) {
    return (
      <EmptyState
        hint={failuresTexts.emptyHint}
        picture={EmptyPicture.CHECK}
        title={failuresTexts.empty}
      />
    );
  }
  return (
    <Stack gap={Space.LARGE}>
      <Paragraph leading={Leading.READING} size={TextSize.SIZE_13_5} tone={TextTone.SOFT}>
        {failuresTexts.note}
      </Paragraph>
      <List.Root look={ListLook.DIVIDED}>
        {failures.map((listed) => (
          <List.Item key={listed.id}>
            <Failure failure={listed} />
          </List.Item>
        ))}
      </List.Root>
    </Stack>
  );
}

function Failure({ failure }: FailureProps): ReactNode {
  const { removingIds } = useStore(failuresStore);
  return (
    <Stack gap={Space.TIGHT}>
      <Text weight={TextWeight.BOLD}>{screenText(failure.screen)}</Text>
      <Text leading={Leading.READING} size={TextSize.SIZE_13_5} tone={TextTone.SOFT}>
        {failureSummary(failure, lastMomentOf(failure))}
      </Text>
      <Disclosure look={DisclosureLook.LINK} title={failuresTexts.details}>
        <List.Root look={ListLook.BOXED}>
          {failureLines(failure).map((line) => (
            <List.Item key={line}>{line}</List.Item>
          ))}
        </List.Root>
      </Disclosure>
      <ButtonRow look={ButtonRowLook.EVEN}>
        <Button
          onPress={() => {
            copyDetails(failure).catch(ignoreFailure);
          }}
          size={ButtonSize.TALL}
        >
          {failuresTexts.copy}
        </Button>
        <Button
          isDisabled={removingIds.has(failure.id)}
          label={removeLabel(failure)}
          onPress={() => {
            takeOut(failure.id).catch(ignoreFailure);
          }}
          size={ButtonSize.TALL}
        >
          {failuresTexts.remove}
        </Button>
      </ButtonRow>
    </Stack>
  );
}

type FailureProps = { failure: ListedFailure };

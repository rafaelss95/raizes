import type { ReactNode } from 'react';
import { useLayoutEffect } from 'react';
import type { StoredCopy } from '#source/infrastructure/backups/stored-copies';
import { WindowName } from '#source/client/app/open-windows';
import { useStore } from '#source/client/app/use-store';
import {
  askToRestore,
  backupsStore,
  BackupsWork,
  copyNow,
  momentOf,
  readCopies,
  restoreAsked,
} from '#source/client/backups/backups-store';
import { ignoreFailure } from '#source/client/controls/elements';
import {
  Button,
  ButtonLook,
  ButtonRow,
  ButtonRowLook,
  ButtonSize,
} from '#source/client/design-system/button';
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
  backupsNoteText,
  backupsTexts,
  restoreLabel,
  restoreQuestion,
} from '#source/client/texts/backups-texts';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { KEPT_MONTH_COUNT } from '#source/infrastructure/backups/copy-names';

const restoringTexts = {
  [BackupsWork.COPY]: backupsTexts.restore,
  [BackupsWork.RESTORE]: backupsTexts.restoring,
} satisfies Record<BackupsWork, string>;

export function BackupsScreen(): ReactNode {
  useLayoutEffect(() => {
    readCopies().catch(ignoreFailure);
  }, []);
  return (
    <MaintenanceWindow tab={WindowName.BACKUPS}>
      <BackupsBody />
    </MaintenanceWindow>
  );
}

function BackupsBody(): ReactNode {
  const { copies, failure, restored } = useStore(backupsStore);
  if (restored != null) {
    return (
      <WindowMessage text={restored}>
        <Button look={ButtonLook.PRIMARY} onPress={() => location.reload()}>
          {backupsTexts.reload}
        </Button>
      </WindowMessage>
    );
  } else if (failure != null) {
    return (
      <WindowMessage text={failure}>
        <Button
          onPress={() => {
            readCopies().catch(ignoreFailure);
          }}
        >
          {suggestionsTexts.retry}
        </Button>
      </WindowMessage>
    );
  }
  return copies == null ? <WaitingArea text={loadingTexts.backups} /> : <Copies copies={copies} />;
}

function Copies({ copies }: CopiesProps): ReactNode {
  const { askedName, work } = useStore(backupsStore);
  return (
    <Stack gap={Space.BROAD}>
      <Paragraph leading={Leading.SNUG} size={TextSize.SIZE_13} tone={TextTone.SOFT}>
        {backupsNoteText(KEPT_MONTH_COUNT)}
      </Paragraph>
      <Button
        isDisabled={work != null}
        look={ButtonLook.PRIMARY}
        onPress={() => {
          copyNow().catch(ignoreFailure);
        }}
        size={ButtonSize.TALL}
      >
        {copyButtonText(work)}
      </Button>
      {copies.length === 0 ? (
        <EmptyState
          hint={backupsTexts.emptyHint}
          picture={EmptyPicture.LEAF}
          title={backupsTexts.empty}
        />
      ) : (
        <List.Root look={ListLook.SEPARATED}>
          {copies.map((copy) => (
            <List.Item key={copy.name}>
              <Text leading={Leading.COMPACT} size={TextSize.SIZE_15} weight={TextWeight.SEMIBOLD}>
                {momentOf(copy)}
              </Text>
              <Text size={TextSize.SIZE_13} tone={TextTone.SOFT}>
                {backupsTexts.kinds[copy.kind]}
              </Text>
              {copy.name === askedName ? (
                <RestoreQuestion copy={copy} work={work} />
              ) : (
                <RestoreOffer copy={copy} isBusy={work != null} />
              )}
            </List.Item>
          ))}
        </List.Root>
      )}
    </Stack>
  );
}

function RestoreOffer({ copy, isBusy }: RestoreOfferProps): ReactNode {
  return (
    <ButtonRow look={ButtonRowLook.END}>
      <Button
        isDisabled={isBusy}
        label={restoreLabel(momentOf(copy))}
        onPress={() => askToRestore(copy.name)}
        size={ButtonSize.TALL}
      >
        {backupsTexts.restore}
      </Button>
    </ButtonRow>
  );
}

function RestoreQuestion({ copy, work }: RestoreQuestionProps): ReactNode {
  const isBusy = work != null;
  return (
    <>
      <Paragraph>{restoreQuestion(momentOf(copy))}</Paragraph>
      <ButtonRow look={ButtonRowLook.END}>
        <Button
          isDisabled={isBusy}
          look={ButtonLook.DANGER}
          onPress={() => {
            restoreAsked().catch(ignoreFailure);
          }}
          size={ButtonSize.TALL}
        >
          {restoreButtonText(work)}
        </Button>
        <Button isDisabled={isBusy} onPress={() => askToRestore(null)} size={ButtonSize.TALL}>
          {backupsTexts.cancel}
        </Button>
      </ButtonRow>
    </>
  );
}

function copyButtonText(work: BackupsWork | null): string {
  switch (work) {
    case BackupsWork.COPY:
      return backupsTexts.copying;
    case BackupsWork.RESTORE:
    case null:
      return backupsTexts.copyNow;
  }
}

function restoreButtonText(work: BackupsWork | null): string {
  return work == null ? backupsTexts.restore : restoringTexts[work];
}

type CopiesProps = { copies: ReadonlyArray<StoredCopy> };

type RestoreOfferProps = { copy: StoredCopy; isBusy: boolean };

type RestoreQuestionProps = { copy: StoredCopy; work: BackupsWork | null };

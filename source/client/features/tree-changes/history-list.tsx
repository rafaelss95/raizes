import type { ReactNode } from 'react';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { HistoryLine, HistoryRow } from '#source/client/tree-changes/history-rows';
import { currentProfile } from '#source/client/access/access-role';
import { useFamily } from '#source/client/app/use-page-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonSize } from '#source/client/design-system/button';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { EndRow } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { TextButton } from '#source/client/design-system/text-button';
import {
  Leading,
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { isKnownPerson } from '#source/client/family/family-store';
import { fullMomentText } from '#source/client/texts/moment-texts';
import { madeByText, treeChangesTexts, undoLabel } from '#source/client/texts/tree-changes-texts';
import { changeStatus } from '#source/client/tree-changes/change-status';
import { builtFamily } from '#source/client/tree-changes/changes-store';
import { historyRows } from '#source/client/tree-changes/history-rows';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

export function HistoryList(props: HistoryListProps): ReactNode {
  const { entries, onChange, onOpenPerson, personId } = props;
  useFamily();
  const rows = historyRows(builtFamily(), entries, personId);
  if (rows.length === 0) {
    return (
      <EmptyState
        hint={treeChangesTexts.emptyHint}
        picture={EmptyPicture.LEAF}
        title={treeChangesTexts.empty}
      />
    );
  }
  return (
    <List.Root look={ListLook.SEPARATED}>
      {rows.map((row) => (
        <List.Item key={row.id} part="history-row">
          <Title onOpenPerson={onOpenPerson} row={row} />
          <Text size={TextSize.SIZE_13} tone={TextTone.SOFT}>
            {madeByText(row.authorName, fullMomentText(row.createdAt) ?? '', row.suggestedBy)}
          </Text>
          <Lines lines={row.lines} />
          <Foot onChange={onChange} row={row} />
        </List.Item>
      ))}
    </List.Root>
  );
}

function Foot({ onChange, row: { id, isOwnStep, isUndone, title } }: FootProps): ReactNode {
  const canChange = isOwnerProfile(currentProfile()) || isOwnStep;
  const press = async (): Promise<void> => {
    const entries = await changeStatus(id, !isUndone);
    if (entries != null) {
      onChange(entries);
    }
  };
  return isUndone || canChange ? (
    <EndRow>
      {isUndone ? (
        <Text size={TextSize.SIZE_13} tone={TextTone.SOFT}>
          {treeChangesTexts.undone}
        </Text>
      ) : null}
      {canChange ? (
        <Button
          label={undoLabel(isUndone, title)}
          onPress={() => {
            press().catch(ignoreFailure);
          }}
          size={ButtonSize.TALL}
        >
          {isUndone ? treeChangesTexts.redo : treeChangesTexts.undo}
        </Button>
      ) : null}
    </EndRow>
  ) : null;
}

function Line({ line: { after, before, label, text = '' } }: LineProps): ReactNode {
  const parts = [
    text,
    before.length === 0 ? '' : `${treeChangesTexts.before}: ${before}`,
    after.length === 0 ? '' : `${treeChangesTexts.after}: ${after}`,
  ].filter((part) => part.length > 0);
  return (
    <>
      {label.length === 0 ? null : (
        <Paragraph leading={Leading.READING} size={TextSize.SIZE_14} weight={TextWeight.BOLD}>
          {label}
        </Paragraph>
      )}
      {parts.map((part) => (
        <Paragraph key={part} leading={Leading.READING} size={TextSize.SIZE_14}>
          {part}
        </Paragraph>
      ))}
    </>
  );
}

function Lines({ lines }: LinesProps): ReactNode {
  return lines.length === 0 ? null : (
    <List.Root look={ListLook.SPACED}>
      {lines.map((line) => (
        <List.Item key={`${line.label} ${line.before} ${line.after}`}>
          <Line line={line} />
        </List.Item>
      ))}
    </List.Root>
  );
}

function Title({ onOpenPerson, row: { personId, title } }: TitleProps): ReactNode {
  return personId != null && isKnownPerson(personId) ? (
    <TextButton
      leading={Leading.SNUG}
      onPress={() => onOpenPerson(personId)}
      size={TextSize.SIZE_15}
      weight={TextWeight.SEMIBOLD}
    >
      {title}
    </TextButton>
  ) : (
    <Text leading={Leading.SNUG} size={TextSize.SIZE_15} weight={TextWeight.SEMIBOLD}>
      {title}
    </Text>
  );
}

type Entries = ReadonlyArray<TreeEntry>;

type FootProps = Pick<HistoryListProps, 'onChange'> & RowProps;

type HistoryListProps = {
  entries: Entries;
  onChange: (entries: Entries) => void;
  onOpenPerson: (id: string) => void;
  personId: string | null;
};

type LineProps = { line: HistoryLine };

type LinesProps = { lines: ReadonlyArray<HistoryLine> };

type RowProps = { row: HistoryRow };

type TitleProps = Pick<HistoryListProps, 'onOpenPerson'> & RowProps;

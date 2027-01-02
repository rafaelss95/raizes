import type { ReactNode } from 'react';
import type { JournalRow } from '#source/client/journal/journal-row';
import { Fold } from '#source/client/design-system/fold';
import { OutsideLink } from '#source/client/design-system/outside-link';
import { RecordRow } from '#source/client/design-system/record-row';
import { ToneChip } from '#source/client/design-system/tone-chip';
import { journalTexts, moreText } from '#source/client/texts/journal-texts';

export function JournalRows(props: JournalRowsProps): ReactNode {
  const { onOpenInquiry, rows, shownCount = rows.length } = props;
  const others = rows.slice(shownCount);
  return (
    <>
      <RowList onOpenInquiry={onOpenInquiry} rows={rows.slice(0, shownCount)} />
      {others.length === 0 ? null : (
        <Fold title={moreText(others.length)}>
          <RowList onOpenInquiry={onOpenInquiry} rows={others} />
        </Fold>
      )}
    </>
  );
}

function RowList({ onOpenInquiry, rows }: RowListProps): ReactNode {
  return (
    <RecordRow.Root>
      {rows.map(({ address = '', chip, details, inquiryId, text, title }, index) => (
        <RecordRow.Item
          chip={chip == null ? null : <ToneChip tone={chip.tone}>{chip.text}</ToneChip>}
          details={details}
          key={`${String(index)} ${title}`}
          onPress={inquiryId == null ? null : (): void => onOpenInquiry(inquiryId)}
          text={text}
          title={title}
        >
          {address.length === 0 ? null : (
            <OutsideLink address={address}>{journalTexts.seeSource}</OutsideLink>
          )}
        </RecordRow.Item>
      ))}
    </RecordRow.Root>
  );
}

type JournalRowsProps = RowListProps & ShownRows;

type RowListProps = { onOpenInquiry: (id: string) => void; rows: ReadonlyArray<JournalRow> };

type ShownRows = { shownCount?: number | undefined };

import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { ShownDisagreement } from '#source/client/panel/shown-disagreements';
import type { ItemToConfirm } from '#source/client/panel/to-confirm';
import { pageAction } from '#source/client/app/page-actions';
import { ChipGroup, NotedChip, NoteTone } from '#source/client/design-system/chip-button';
import { StatusRows } from '#source/client/design-system/status-rows';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { SheetLine } from '#source/client/features/person-sheet/sheet-line';
import { isClosedToGuest } from '#source/client/panel/closed-person';
import { shownDisagreements } from '#source/client/panel/shown-disagreements';
import { toConfirmOf } from '#source/client/panel/to-confirm';
import { disagreementTexts } from '#source/client/texts/disagreements-texts';
import { toConfirmTexts } from '#source/client/texts/to-confirm-texts';

export function DoubtLines({ person }: DoubtLinesProps): ReactNode {
  const items = isClosedToGuest(person) ? [] : toConfirmOf(person);
  const disagreements = shownDisagreements(person.id);
  return (
    <>
      {items.length === 0 ? null : (
        <SheetLine label={toConfirmTexts.heading}>
          <StatusRows.Root>
            {items.map((item, index) => (
              <RowToConfirm item={item} key={`${String(index)} ${item.name}`} />
            ))}
          </StatusRows.Root>
        </SheetLine>
      )}
      {disagreements.length === 0 ? null : (
        <SheetLine label={disagreementTexts.heading}>
          <ChipGroup>
            {disagreements.map((disagreement) => (
              <DisagreementChip disagreement={disagreement} key={disagreement.kind} />
            ))}
          </ChipGroup>
        </SheetLine>
      )}
    </>
  );
}

function DisagreementChip({
  disagreement: { kind, pair, readings },
}: DisagreementChipProps): ReactNode {
  const { title } = disagreementTexts.kinds[kind];
  return (
    <NotedChip
      label={disagreementTexts.open(title)}
      note={readings}
      onPress={() => pageAction('openCompare')(pair)}
      tone={NoteTone.PLAIN}
    >
      {title}
    </NotedChip>
  );
}

function RowToConfirm({ item: { kind, name, reason } }: RowToConfirmProps): ReactNode {
  return (
    <StatusRows.Row
      name={<GlossaryText>{name}</GlossaryText>}
      reason={reason == null ? null : <GlossaryText>{reason}</GlossaryText>}
      status={<GlossaryText>{toConfirmTexts.statuses[kind]}</GlossaryText>}
    />
  );
}

type DisagreementChipProps = { disagreement: ShownDisagreement };

type DoubtLinesProps = { person: Person };

type RowToConfirmProps = { item: ItemToConfirm };

import type { ReactNode } from 'react';
import { ChipButton, ChipColumns, ChipGroup } from '#source/client/design-system/chip-button';
import { personOf } from '#source/client/family/family-store';
import { useLinkActions } from '#source/client/features/common/link-actions';

const LONGEST_SHORT_NAME = 15;

export function PersonChip({ name, personId }: PersonChipProps): ReactNode {
  const { openPerson } = useLinkActions();
  return (
    <ChipButton onPress={() => openPerson(personId)} part="person-chip" personId={personId}>
      {name ?? personOf(personId).name}
    </ChipButton>
  );
}

export function PersonChips({ ids }: PersonChipsProps): ReactNode {
  return (
    <ChipGroup columns={areShortNames(ids) ? ChipColumns.TWO : ChipColumns.ONE}>
      {ids.map((id) => (
        <PersonChip key={id} personId={id} />
      ))}
    </ChipGroup>
  );
}

function areShortNames(ids: ReadonlyArray<string>): boolean {
  return ids.length > 1 && ids.every((id) => personOf(id).name.length <= LONGEST_SHORT_NAME);
}

type PersonChipProps = { name?: string; personId: string };

type PersonChipsProps = { ids: ReadonlyArray<string> };

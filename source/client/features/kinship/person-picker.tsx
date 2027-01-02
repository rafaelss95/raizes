import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { GrowingList } from '#source/client/design-system/growing-list';
import { PickList } from '#source/client/design-system/pick-list';
import { SearchField, SearchLook } from '#source/client/design-system/search-field';
import { Paragraph } from '#source/client/design-system/typography';
import { personOf } from '#source/client/family/family-store';
import { roleInList } from '#source/client/family/people-list';
import { peopleToPick } from '#source/client/kinship-window/people-to-pick';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';

export function PersonPicker({ chosenId, hiddenId, onPick }: PersonPickerProps): ReactNode {
  const [searchText, setSearchText] = useState('');
  const sections = useMemo(
    () => [
      {
        frame: pickRows,
        key: 'people',
        rows: peopleToPick(searchText, hiddenId).map(
          (id) => (): ReactNode => optionOf({ chosenId, id, onPick }),
        ),
      },
    ],
    [chosenId, hiddenId, onPick, searchText],
  );
  const isEmpty = sections.every(({ rows }) => rows.length === 0);
  return (
    <>
      <SearchField
        label={kinshipWindowCopy.search}
        look={SearchLook.ROOMY}
        onChange={setSearchText}
        value={searchText}
      />
      <PickList.Root key={searchText}>
        {isEmpty ? (
          <Paragraph>{kinshipWindowCopy.nobodyFound}</Paragraph>
        ) : (
          <GrowingList sections={sections} />
        )}
      </PickList.Root>
    </>
  );
}

function pickRows(rows: ReadonlyArray<ReactNode>): ReactNode {
  return <PickList.Rows>{rows}</PickList.Rows>;
}

function optionOf({ chosenId, id, onPick }: PickedOption): ReactNode {
  return (
    <PickList.Option
      detail={roleInList(id)}
      isChosen={id === chosenId}
      key={id}
      name={personOf(id).name}
      onPress={() => onPick(id)}
    />
  );
}

type PersonPickerProps = {
  chosenId: string | null;
  hiddenId: string | null;
  onPick: (id: string) => void;
};

type PickedOption = { chosenId: string | null; id: string; onPick: (id: string) => void };

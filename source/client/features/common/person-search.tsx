import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { PickListHeight } from '#source/client/design-system/pick-list';
import { GrowingList } from '#source/client/design-system/growing-list';
import { PickList } from '#source/client/design-system/pick-list';
import { SearchField, SearchLook } from '#source/client/design-system/search-field';
import { Paragraph } from '#source/client/design-system/typography';
import { personOf } from '#source/client/family/family-store';
import { roleInList } from '#source/client/family/people-list';

export function PersonSearch(props: PersonSearchProps): ReactNode {
  const { chosenId, ids, onPick, texts } = props;
  const sections = useMemo(
    () => [
      {
        frame: pickRows,
        key: 'people',
        rows: ids.map((id) => (): ReactNode => optionOf({ chosenId, id, onPick })),
      },
    ],
    [chosenId, ids, onPick],
  );
  return (
    <>
      <SearchField
        label={texts.search}
        look={SearchLook.ROOMY}
        onChange={props.onSearch}
        value={props.searchText}
      />
      <PickList.Root height={props.height} key={props.searchText}>
        {ids.length === 0 ? (
          <Paragraph>{texts.nobodyFound}</Paragraph>
        ) : (
          <GrowingList sections={sections} />
        )}
      </PickList.Root>
    </>
  );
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

function pickRows(rows: ReadonlyArray<ReactNode>): ReactNode {
  return <PickList.Rows>{rows}</PickList.Rows>;
}

type PersonSearchProps = {
  chosenId: string | null;
  height: PickListHeight;
  ids: ReadonlyArray<string>;
  onPick: (id: string) => void;
  onSearch: (text: string) => void;
  searchText: string;
  texts: PersonSearchTexts;
};

type PersonSearchTexts = { nobodyFound: string; search: string };

type PickedOption = { chosenId: string | null; id: string; onPick: (id: string) => void };

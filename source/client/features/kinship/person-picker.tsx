import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { PickListHeight } from '#source/client/design-system/pick-list';
import { PersonSearch } from '#source/client/features/common/person-search';
import { peopleToPick } from '#source/client/kinship-window/people-to-pick';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';

export function PersonPicker({ chosenId, hiddenId, onPick }: PersonPickerProps): ReactNode {
  const [searchText, setSearchText] = useState('');
  const ids = useMemo(() => peopleToPick(searchText, hiddenId), [hiddenId, searchText]);
  return (
    <PersonSearch
      chosenId={chosenId}
      height={PickListHeight.FILLING}
      ids={ids}
      onPick={onPick}
      onSearch={setSearchText}
      searchText={searchText}
      texts={kinshipWindowCopy}
    />
  );
}

type PersonPickerProps = {
  chosenId: string | null;
  hiddenId: string | null;
  onPick: (id: string) => void;
};

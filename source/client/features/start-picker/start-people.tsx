import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { StartQuestion } from '#source/client/windows/start-choice';
import { currentStartPersonId, hasChosenStart } from '#source/client/app/start-person';
import { PickListHeight } from '#source/client/design-system/pick-list';
import { PersonSearch } from '#source/client/features/common/person-search';
import { pageCopy } from '#source/client/texts/page-texts';
import { startPickerCopy } from '#source/client/texts/windows-texts';
import { choosePerson, peopleToStart } from '#source/client/windows/start-choice';

const searchTexts = { nobodyFound: startPickerCopy.nobodyFound, search: pageCopy.searchPerson };

export function StartPeople({ question }: StartPeopleProps): ReactNode {
  const [searchText, setSearchText] = useState('');
  const ids = useMemo(() => peopleToStart(searchText, question), [question, searchText]);
  return (
    <PersonSearch
      chosenId={hasChosenStart() ? currentStartPersonId() : null}
      height={PickListHeight.STEADY}
      ids={ids}
      onPick={(id) => choosePerson(id, question)}
      onSearch={setSearchText}
      searchText={searchText}
      texts={searchTexts}
    />
  );
}

type StartPeopleProps = { question: StartQuestion };

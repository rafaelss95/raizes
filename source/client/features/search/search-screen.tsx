import type { ReactNode } from 'react';
import { useLayoutEffect, useMemo, useState } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { FoundDocument } from '#source/client/search/found-documents';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { useFamily } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { viewState } from '#source/client/app/view-state';
import { foundPeople } from '#source/client/controls/search-hits';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { GrowingList } from '#source/client/design-system/growing-list';
import { SearchWindow } from '#source/client/design-system/search-window';
import { kinshipWithName } from '#source/client/family/kinship';
import { clueBadges, documentPicture } from '#source/client/features/common/document-picture';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { foundList } from '#source/client/search/found-list';
import { commonTexts } from '#source/client/texts/common-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { searchTexts } from '#source/client/texts/search-texts';

enum FoundGroup {
  DOCUMENTS = 'documents',
  PEOPLE = 'people',
}

const nowhere: Jump = { group: null, number: 0 };
const windowTexts = {
  clear: pageCopy.clearSearch,
  close: commonTexts.close,
  name: pageShellTexts.searchFamily,
  results: pageCopy.searchResults,
};

export function SearchScreen({ onClose }: ScreenProps): ReactNode {
  const { people: everyone } = useFamily();
  const [query, setQuery] = useState('');
  const [jump, setJump] = useState(nowhere);
  const searchText = query.trim();
  const people = useMemo(() => foundPeople(everyone, searchText), [everyone, searchText]);
  const list = useFoundList(searchText);
  const documents = list ?? [];
  const hasBoth = people.length > 0 && documents.length > 0;
  const isEmpty = people.length === 0 && list?.length === 0;
  return (
    <SearchWindow.Root
      hints={<Hints />}
      isEmpty={isEmpty}
      jumps={
        hasBoth ? (
          <Jumps
            documentCount={documents.length}
            onJump={(group) => setJump({ group, number: jump.number + 1 })}
            peopleCount={people.length}
          />
        ) : null
      }
      onSearch={(written) => {
        setQuery(written);
        setJump(nowhere);
      }}
      query={query}
      texts={windowTexts}
    >
      <FoundPeople jump={jump} key={searchText} onLeave={onClose} people={people} />
      {documents.length === 0 ? null : (
        <SearchWindow.Group isApart shownNumber={jumpNumber(jump, FoundGroup.DOCUMENTS)}>
          <SearchWindow.Heading>{searchTexts.inDocuments}</SearchWindow.Heading>
          {documents.map((found) => (
            <FoundRow found={found} key={found.familyDocument.id} query={query} />
          ))}
        </SearchWindow.Group>
      )}
      {isEmpty ? <NothingFound /> : null}
    </SearchWindow.Root>
  );
}

function FoundPeople({ jump, onLeave, people }: FoundPeopleProps): ReactNode {
  const sections = useMemo(
    () => [
      {
        frame: (rows: ReadonlyArray<ReactNode>): ReactNode => rows,
        key: 'people',
        rows: people.map((person) => personRow.bind(null, person, onLeave)),
      },
    ],
    [onLeave, people],
  );
  return (
    <SearchWindow.Group isApart={false} shownNumber={jumpNumber(jump, FoundGroup.PEOPLE)}>
      <GrowingList isComplete={jump.group === FoundGroup.DOCUMENTS} sections={sections} />
    </SearchWindow.Group>
  );
}

function FoundRow({ found, query }: FoundRowProps): ReactNode {
  const { excerptPieces, familyDocument, titlePieces } = found;
  const { id } = familyDocument;
  return (
    <SearchWindow.Document
      badges={clueBadges(familyDocument)}
      excerptPieces={excerptPieces}
      id={`document ${id}`}
      note={ownerAndYear(familyDocument)}
      onPress={() => pageAction('openDocument')(id, { searchText: query })}
      picture={documentPicture(familyDocument)}
      titlePieces={titlePieces}
    />
  );
}

function Hints(): ReactNode {
  return (
    <>
      <SearchWindow.Hint keys={[pageCopy.keyUp, pageCopy.keyDown]}>
        {pageCopy.searchHintMove}
      </SearchWindow.Hint>
      <SearchWindow.Hint keys={[pageCopy.keyEnter]}>{pageCopy.searchHintOpen}</SearchWindow.Hint>
      <SearchWindow.Hint keys={[pageCopy.keyEscape]}>{pageCopy.searchHintClose}</SearchWindow.Hint>
    </>
  );
}

function jumpNumber({ group, number }: Jump, wanted: FoundGroup): number {
  return group === wanted ? number : 0;
}

function Jumps({ documentCount, onJump, peopleCount }: JumpsProps): ReactNode {
  return (
    <>
      <SearchWindow.Jump onPress={() => onJump(FoundGroup.PEOPLE)}>
        {searchTexts.people(peopleCount)}
      </SearchWindow.Jump>
      <SearchWindow.Jump onPress={() => onJump(FoundGroup.DOCUMENTS)}>
        {searchTexts.documents(documentCount)}
      </SearchWindow.Jump>
    </>
  );
}

function NothingFound(): ReactNode {
  return (
    <SearchWindow.Group isApart shownNumber={0}>
      <EmptyState
        hint={searchTexts.emptyHint}
        picture={EmptyPicture.LENS}
        title={searchTexts.empty}
      />
    </SearchWindow.Group>
  );
}

function personRow({ id, name }: Person, leave: () => void): ReactNode {
  return (
    <SearchWindow.Person
      detail={kinshipWithName(viewState.rootId, id)}
      id={id}
      key={id}
      name={name}
      onPress={() => {
        leave();
        pageAction('openPerson')(id);
        pageAction('updateFiltersBadge')();
      }}
    />
  );
}

function useFoundList(searchText: string): ReadonlyArray<FoundDocument> | null {
  const found = useStore(foundList);
  useLayoutEffect(() => pageAction('showFoundDocuments')(searchText), [searchText]);
  return found?.searchText === searchText ? found.documents : null;
}

type FoundPeopleProps = { jump: Jump; onLeave: () => void; people: ReadonlyArray<Person> };

type FoundRowProps = { found: FoundDocument; query: string };

type Jump = { group: FoundGroup | null; number: number };

type JumpsProps = {
  documentCount: number;
  onJump: (group: FoundGroup) => void;
  peopleCount: number;
};

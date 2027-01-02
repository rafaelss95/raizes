import type { ReactNode } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { Person } from '#source/client/family/family-types';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { FaceList } from '#source/client/design-system/face-list';
import { LetterSection } from '#source/client/design-system/letter-section';
import { cardYears } from '#source/client/family/card-dates';
import { roleInList } from '#source/client/family/people-list';
import { CrossText } from '#source/client/features/common/cross-text';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { peopleSections } from '#source/client/people/people-sections';

export function peopleRows(
  people: ReadonlyArray<Person>,
  viewerId: string | null,
): ReadonlyArray<GrowingSection> {
  const { byInitial, viewerPeople } = peopleSections(people, viewerId);
  const letters = byInitial.map(({ initial, people: listed }) => ({
    frame: (rows: ReadonlyArray<ReactNode>): ReactNode => (
      <LetterSection letter={initial}>
        <FaceList.Root>{rows}</FaceList.Root>
      </LetterSection>
    ),
    key: initial,
    rows: rowsOf(listed),
  }));
  const viewer = {
    frame: (rows: ReadonlyArray<ReactNode>): ReactNode => <FaceList.Root>{rows}</FaceList.Root>,
    key: 'viewer',
    rows: rowsOf(viewerPeople),
  };
  return [viewer, ...letters];
}

function personRow(person: Person): ReactNode {
  return <PersonRow key={person.id} person={person} />;
}

function PersonRow({ person }: PersonRowProps): ReactNode {
  const { id, name } = person;
  return (
    <FaceList.Row
      detail={<CrossText text={cardYears(person)} />}
      face={<FamilyMonogram personId={id} />}
      name={name}
      onPress={() => {
        closeWindow(WindowName.PEOPLE);
        pageAction('openPerson')(id);
        pageAction('selectPerson')(id);
      }}
      role={roleInList(id)}
    />
  );
}

function rowsOf(people: ReadonlyArray<Person>): GrowingSection['rows'] {
  return people.map((person) => personRow.bind(null, person));
}

type PersonRowProps = { person: Person };

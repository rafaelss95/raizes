import type { ReactNode } from 'react';
import { memo } from 'react';
import type { Generation, GenerationList } from '#source/client/views/current-generations';
import type { FamilyGroup, GroupPerson } from '#source/client/views/generation-groups';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import {
  GenerationIndex,
  GenerationLink,
  GenerationRows,
  GenerationSection,
  GroupSide,
  PeopleGroup,
  PersonLine,
  PersonRow,
} from '#source/client/design-system/reading/generation-list';
import { cardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { shortPersonName } from '#source/client/family/names';
import { CrossText } from '#source/client/features/common/cross-text';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { peopleTexts } from '#source/client/texts/people-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { familyGroups } from '#source/client/views/generation-groups';

const COLUMNS = 4;
const PHONE_COLUMNS = 2;
const Section = memo(SectionOfGeneration);
const groupSides = {
  [FamilySide.FATHER]: GroupSide.FATHER,
  [FamilySide.MOTHER]: GroupSide.MOTHER,
} satisfies Record<FamilySide, GroupSide>;

export function Generations({ currentLevel, list }: GenerationsProps): ReactNode {
  const { direct, generations } = list;
  return generations.length === 0 ? (
    <EmptyState hint={viewCopy.emptyHint} picture={EmptyPicture.LENS} title={peopleTexts.empty} />
  ) : (
    <>
      <GenerationIndex label={viewCopy.generations}>
        {generations.map(({ level, name }) => (
          <GenerationLink
            isCurrent={currentLevel == null ? undefined : currentLevel === level}
            key={level}
            level={level}
          >
            {name.link}
          </GenerationLink>
        ))}
      </GenerationIndex>
      <GenerationRows>
        {generations.map((generation) => (
          <Section direct={direct} generation={generation} key={generation.level} />
        ))}
      </GenerationRows>
    </>
  );
}

function Group({ direct, group }: GroupProps): ReactNode {
  const { origin, people, side, title } = group;
  return (
    <PeopleGroup
      columnCount={Math.min(COLUMNS, people.length)}
      mobileColumnCount={Math.min(PHONE_COLUMNS, people.length)}
      origin={origin}
      side={side == null ? GroupSide.ROOT : groupSides[side]}
      title={title}
    >
      {people.map((person) => (
        <Row isDirect={direct.has(person.id)} key={person.id} row={person} />
      ))}
    </PeopleGroup>
  );
}

function Row({ isDirect, row }: RowProps): ReactNode {
  const { id, note } = row;
  const person = personOf(id);
  const lines = [cardYears(person), note].filter((line) => line.length > 0);
  return (
    <PersonRow
      isDirect={isDirect}
      name={shortPersonName(person)}
      personId={id}
      picture={<FamilyMonogram personId={id} />}
      title={person.name}
    >
      {lines.map((line) => (
        <PersonLine key={line}>
          <CrossText text={line} />
        </PersonLine>
      ))}
    </PersonRow>
  );
}

function SectionOfGeneration({ direct, generation }: SectionProps): ReactNode {
  const { ids, level, name } = generation;
  return (
    <GenerationSection
      count={viewCopy.peopleCount(ids.length)}
      heading={name.heading}
      level={level}
    >
      {familyGroups(ids, direct).map((group) => (
        <Group direct={direct} group={group} key={group.people.map(({ id }) => id).join(' ')} />
      ))}
    </GenerationSection>
  );
}

type GenerationsProps = { currentLevel: number | null; list: GenerationList };

type GroupProps = { direct: ReadonlySet<string>; group: FamilyGroup };

type RowProps = { isDirect: boolean; row: GroupPerson };

type SectionProps = { direct: ReadonlySet<string>; generation: Generation };

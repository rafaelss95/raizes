import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { OriginPerson, OriginPlace } from '#source/client/family/ancestor-origins';
import type { OriginGroup } from '#source/client/origins/origin-shares';
import { pageAction } from '#source/client/app/page-actions';
import { GrowingList } from '#source/client/design-system/growing-list';
import { PictureRows } from '#source/client/design-system/picture-rows';
import { HeadingSpace, Hint, PinnedSection } from '#source/client/design-system/section-heading';
import { ShareHeading, SharePercent } from '#source/client/design-system/share-list';
import { UNKNOWN_KEY } from '#source/client/family/ancestor-origins';
import { bloodKinship } from '#source/client/family/blood-kinship';
import { personOf } from '#source/client/family/family-store';
import { Monogram } from '#source/client/features/common/monogram';
import { clueText, peopleGroups, placeName } from '#source/client/origins/origin-shares';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';
import { sharePercentText } from '#source/client/texts/percent-texts';
import { progressTexts } from '#source/client/texts/progress-texts';

export function OriginPeople({ onLeave, place, rootId }: OriginPeopleProps): ReactNode {
  const { stopHint, unknownHint } = ancestorOriginTexts;
  const sections = useMemo(
    () => peopleGroups(place).map((group) => sectionOf(group, { onLeave, rootId })),
    [onLeave, place, rootId],
  );
  return (
    <>
      <ShareHeading percent={sharePercentText(place.share)}>{placeName(place)}</ShareHeading>
      <Hint space={HeadingSpace.WIDE}>{place.key === UNKNOWN_KEY ? unknownHint : stopHint}</Hint>
      <GrowingList sections={sections} />
    </>
  );
}

function PersonRow({ onLeave, person, rootId }: PersonRowProps): ReactNode {
  const { id, share } = person;
  return (
    <PictureRows.Row
      aside={<SharePercent>{sharePercentText(share)}</SharePercent>}
      details={[bloodKinship(rootId, id) ?? progressTexts.startPerson, clueText(person)]}
      onPress={() => {
        onLeave();
        pageAction('openPerson')(id);
      }}
      picture={<Monogram personId={id} />}
      title={personOf(id).name}
    />
  );
}

function personRow(person: OriginPerson, { onLeave, rootId }: Reading): ReactNode {
  return <PersonRow key={person.id} onLeave={onLeave} person={person} rootId={rootId} />;
}

function sectionOf({ people, share, title }: OriginGroup, reading: Reading): GrowingSection {
  return {
    frame: (rows): ReactNode => {
      const list = <PictureRows.Root>{rows}</PictureRows.Root>;
      return title == null ? (
        list
      ) : (
        <PinnedSection count={sharePercentText(share)} title={title}>
          {list}
        </PinnedSection>
      );
    },
    key: title ?? '',
    rows: people.map((person) => (): ReactNode => personRow(person, reading)),
  };
}

type OriginPeopleProps = Reading & ShownPlace;

type PersonRowProps = Reading & ShownPerson;

type Reading = { onLeave: () => void; rootId: string };

type ShownPerson = { person: OriginPerson };

type ShownPlace = { place: OriginPlace };

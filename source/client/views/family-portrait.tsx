import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { canEditPerson } from '#source/client/access/edit-right';
import { viewState } from '#source/client/app/view-state';
import { AvatarSize } from '#source/client/design-system/avatar';
import {
  Figure,
  FigureChildren,
  FigureLink,
  FigureParents,
  FigurePlace,
  FigureRow,
  FigureSiblings,
  FigureTrail,
  MiddleFigure,
  PartnerLine,
  PortraitFrame,
  SiblingDots,
  SiblingRoom,
  TrailStep,
  UnknownFigure,
} from '#source/client/design-system/reading/family-portrait';
import { cardYears } from '#source/client/family/card-dates';
import { countWithWord } from '#source/client/family/count-words';
import { personOf } from '#source/client/family/family-store';
import { FamilySide, LifeFact } from '#source/client/family/family-types';
import { kinshipLabel } from '#source/client/family/kinship';
import { isWeakLink, isWeakLinkBetween } from '#source/client/family/link-level';
import { weakLinkWords } from '#source/client/family/link-words';
import { nameWithSurname, shortPersonName } from '#source/client/family/names';
import { areFormerSpouses, childIds, coupleIds } from '#source/client/family/relatives';
import { CrossText } from '#source/client/features/common/cross-text';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { factPlace } from '#source/client/panel/place-lines';
import { panelCopy } from '#source/client/texts/panel-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { trailTo } from '#source/client/views/family-trail';
import { halfSiblingLabel, siblingGroup } from '#source/client/views/siblings';
import { unionText } from '#source/client/views/union-words';

const MANY_NEIGHBORS = 3;
const ROW_CHILDREN = 4;
const neighborPlaces = [FigurePlace.NEAREST, FigurePlace.NEXT, FigurePlace.FARTHEST];
const parentPlaces = {
  [FamilySide.FATHER]: FigurePlace.FATHER,
  [FamilySide.MOTHER]: FigurePlace.MOTHER,
} satisfies Record<FamilySide, FigurePlace>;

export function FamilyPortrait({ id, isEntering }: FamilyPortraitProps): ReactNode {
  const person = personOf(id);
  return (
    <PortraitFrame isEntering={isEntering}>
      <Trail id={id} />
      <FigureParents link={linkLook(isWeakLink(id))}>
        <Parent person={person} side={FamilySide.FATHER} />
        <Parent person={person} side={FamilySide.MOTHER} />
      </FigureParents>
      <Siblings id={id} />
      <Center person={person} />
      <Children id={id} />
    </PortraitFrame>
  );
}

function Center({ person }: CenterProps): ReactNode {
  const { id, name, places = [] } = person;
  const years = cardYears(person);
  const birthPlaces = places.filter(({ fact }) => fact === LifeFact.BIRTH);
  const facts = [years, factPlace(birthPlaces, panelCopy.birth, years).text].filter(
    (fact) => fact.length > 0,
  );
  return (
    <MiddleFigure
      action={viewCopy.seePerson}
      facts={<CrossText text={facts.join(' · ')} />}
      kinship={kinshipOf(id)}
      name={name}
      note={weakLinkWords(id)}
      personId={id}
    >
      <Partners id={id} />
    </MiddleFigure>
  );
}

function Children({ id }: PersonIdProps): ReactNode {
  const children = childIds(id);
  if (children.length === 0) {
    return null;
  }
  const isInRow = children.length <= ROW_CHILDREN;
  return (
    <FigureChildren
      heading={isInRow ? null : countWithWord(children, ...viewCopy.children)}
      row={isInRow ? FigureRow.ROW : FigureRow.GRID}
    >
      {children.map((child) => (
        <PersonFigure
          id={child}
          key={child}
          link={linkLook(isWeakLinkBetween(id, child))}
          note={kinshipOf(child)}
          place={FigurePlace.CHILD}
        />
      ))}
    </FigureChildren>
  );
}

function Parent({ person, side }: ParentProps): ReactNode {
  const parentId = person[side];
  return parentId == null ? (
    <UnknownFigure
      action={canEditPerson(person.id) ? viewCopy.add : viewCopy.suggest}
      name={viewCopy[side]}
      personId={person.id}
    />
  ) : (
    <PersonFigure id={parentId} note={kinshipOf(parentId)} place={parentPlaces[side]} />
  );
}

function Partners({ id }: PersonIdProps): ReactNode {
  const partners = coupleIds(id).toSorted(
    (one, other) => Number(areFormerSpouses(id, one)) - Number(areFormerSpouses(id, other)),
  );
  return partners.map((partner) => (
    <PartnerLine
      key={partner}
      name={nameWithSurname(partner)}
      personId={partner}
      title={personOf(partner).name}
    >
      {unionText(id, partner)}
    </PartnerLine>
  ));
}

function PersonFigure({ id, link, note, place }: PersonFigureProps): ReactNode {
  const person = personOf(id);
  const words = weakLinkWords(id);
  return (
    <Figure
      link={link ?? FigureLink.PROVEN}
      name={shortPersonName(person)}
      note={note}
      personId={id}
      picture={<FamilyMonogram personId={id} />}
      place={place}
      spoken={words == null ? null : `, ${words}`}
      title={person.name}
      years={<CrossText text={cardYears(person)} />}
    />
  );
}

function Siblings({ id }: PersonIdProps): ReactNode {
  const siblings = siblingGroup(id);
  const count = siblings.length;
  const place = siblings.indexOf(id);
  const neighborsAt = (step: number): ReadonlyArray<ReactNode> =>
    neighborPlaces.flatMap((figurePlace, index) => {
      const sibling = siblings[place + step * (index + 1)];
      return sibling == null
        ? []
        : [
            <PersonFigure
              id={sibling}
              key={sibling}
              note={halfSiblingLabel(id, sibling)}
              place={figurePlace}
            />,
          ];
    });
  return (
    <FigureSiblings
      after={neighborsAt(1)}
      before={neighborsAt(-1).toReversed()}
      rooms={siblingRooms(place, count - place - 1)}
    >
      <FamilyMonogram personId={id} size={AvatarSize.LARGE} />
      {count === 1 ? null : (
        <SiblingDots count={count} label={viewCopy.siblingPlace(place + 1, count)} place={place} />
      )}
    </FigureSiblings>
  );
}

function Trail({ id }: PersonIdProps): ReactNode {
  const steps = trailTo(viewState.rootId, id);
  return steps.length === 1 ? null : (
    <FigureTrail current={kinshipOf(id)} label={viewCopy.trail}>
      {steps.slice(0, -1).map((step) => (
        <TrailStep key={step} personId={step}>
          {kinshipOf(step)}
        </TrailStep>
      ))}
    </FigureTrail>
  );
}

function kinshipOf(id: string): string {
  return kinshipLabel(viewState.rootId, id);
}

function linkLook(isWeak: boolean): FigureLink {
  return isWeak ? FigureLink.WEAK : FigureLink.PROVEN;
}

function siblingRooms(before: number, after: number): ReadonlyArray<SiblingRoom> {
  return [
    before > 0 ? [SiblingRoom.SOME_BEFORE] : [],
    after > 0 ? [SiblingRoom.SOME_AFTER] : [],
    before > 1 ? [SiblingRoom.MORE_BEFORE] : [],
    after > 1 ? [SiblingRoom.MORE_AFTER] : [],
    before > MANY_NEIGHBORS ? [SiblingRoom.MANY_BEFORE] : [],
    after > MANY_NEIGHBORS ? [SiblingRoom.MANY_AFTER] : [],
  ].flat();
}

type CenterProps = { person: Person };

type FamilyPortraitProps = { id: string; isEntering: boolean };

type ParentProps = { person: Person; side: FamilySide };

type PersonFigureProps = { id: string; link?: FigureLink; note: string; place: FigurePlace };

type PersonIdProps = { id: string };

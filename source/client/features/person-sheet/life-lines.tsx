import type { ReactNode } from 'react';
import type { Person, PersonPlace } from '#source/client/family/family-types';
import type { LifeFactText } from '#source/client/panel/fact-lines';
import type { PlaceSet } from '#source/client/panel/place-lines';
import { PlaceGroup, PlaceItem, Places } from '#source/client/design-system/place-link';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { FactText, SheetPlace } from '#source/client/features/person-sheet/fact-text';
import { GodparentLine } from '#source/client/features/person-sheet/godparent-lines';
import { SheetLine } from '#source/client/features/person-sheet/sheet-line';
import { firstFacts, laterFacts } from '#source/client/panel/fact-lines';
import { isEmptyValue } from '#source/client/panel/facts';
import { placeSets } from '#source/client/panel/place-lines';
import { panelCopy } from '#source/client/texts/panel-texts';

export function LifeLines({ hasMarriageFact, person }: LifeLinesProps): ReactNode {
  return (
    <>
      <FactLines facts={firstFacts(person)} />
      <GodparentLine person={person} />
      <FactLines facts={laterFacts(person, hasMarriageFact)} />
    </>
  );
}

export function OtherPlacesLine({ person }: PersonLineProps): ReactNode {
  const others = (person.places ?? []).filter(({ fact }) => fact == null);
  return others.length === 0 ? null : (
    <SheetLine label={panelCopy.places}>
      <PlaceSets places={others} />
    </SheetLine>
  );
}

export function TextLines({ label, texts }: TextLinesProps): ReactNode {
  return texts.map((text, index) => (
    <SheetLine key={`${String(index)} ${text}`} label={index === 0 ? label : ''}>
      <GlossaryText>{text}</GlossaryText>
    </SheetLine>
  ));
}

function FactLines({ facts }: FactLinesProps): ReactNode {
  return facts.map(({ label, value }, index) =>
    isEmptyValue(value) ? null : (
      <SheetLine key={`${String(index)} ${label}`} label={label}>
        <FactText value={value} />
      </SheetLine>
    ),
  );
}

function PlaceSetItems({ set: { label, places } }: PlaceSetProps): ReactNode {
  const [only] = places;
  if (only != null && places.length === 1) {
    return <SheetPlace place={only} />;
  }
  return (
    <PlaceGroup kind={label == null ? null : <GlossaryText>{label}</GlossaryText>}>
      {places.map((place) => (
        <PlaceItem key={place.mapLabel}>
          <SheetPlace place={place} />
        </PlaceItem>
      ))}
    </PlaceGroup>
  );
}

function PlaceSets({ places }: PlaceSetsProps): ReactNode {
  return (
    <Places>
      {placeSets(places, panelCopy.places).map((set) => (
        <PlaceSetItems key={set.places.map(({ mapLabel }) => mapLabel).join(' ')} set={set} />
      ))}
    </Places>
  );
}

type FactLinesProps = { facts: ReadonlyArray<LifeFactText> };

type LifeLinesProps = { hasMarriageFact: boolean; person: Person };

type PersonLineProps = { person: Person };

type PlaceSetProps = { set: PlaceSet };

type PlaceSetsProps = { places: ReadonlyArray<PersonPlace> };

type TextLinesProps = { label: string; texts: ReadonlyArray<string> };

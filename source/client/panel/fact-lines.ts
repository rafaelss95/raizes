import type { Person, PersonDetail, PersonPlace } from '#source/client/family/family-types';
import type { Fact } from '#source/client/panel/facts';
import type { FactPlace } from '#source/client/panel/place-lines';
import type { PlacedText } from '#source/client/panel/text-without-places';
import { twinBirthplace } from '#source/client/family/birth-origin';
import { LifeFact } from '#source/client/family/family-types';
import { oldestMention } from '#source/client/family/known-year';
import { byGender } from '#source/client/family/relatives';
import { twinWord } from '#source/client/family/twins';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { valueHtml } from '#source/client/panel/fact-markup';
import {
  birthLabel,
  factOf,
  factSource,
  factWithOrigin,
  isEmptyValue,
  OriginLayout,
  plainValue,
  valueOfPlace,
} from '#source/client/panel/facts';
import { godparentLines } from '#source/client/panel/godparent-lines';
import { factPlace } from '#source/client/panel/place-lines';
import { sourceLink } from '#source/client/panel/source-links';
import { placedText } from '#source/client/panel/text-without-places';
import { cardCopy } from '#source/client/texts/card-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { twinTexts } from '#source/client/texts/twin-texts';

const NOTE_START = '(';
const toldFacts: ReadonlySet<LifeFact> = new Set([
  LifeFact.BAPTISM,
  LifeFact.BURIAL,
  LifeFact.LATER_MARRIAGE,
  LifeFact.MARRIAGE,
]);

export function factLines(person: Person, hasMarriages = true): ReadonlyArray<string> {
  return [
    linesOf(firstFacts(person)),
    godparentLines(person),
    linesOf(laterFacts(person, hasMarriages)),
  ].flat();
}

export function factsOf(person: Person, hasMarriages = true): ReadonlyArray<LifeFactText> {
  return [firstFacts(person), laterFacts(person, hasMarriages)].flat();
}

export function isToldInFact(person: Person, { fact }: PersonDetail): boolean {
  return (
    fact != null &&
    toldFacts.has(fact) &&
    !(fact === LifeFact.MARRIAGE && person.marriage != null) &&
    !(fact === LifeFact.BAPTISM && person.baptism != null)
  );
}

function birthFact(person: Person): LifeFactText {
  const { birth } = person;
  const places = placesOf(person, LifeFact.BIRTH);
  const [firstPlace] = places;
  if (birth == null) {
    const label = firstPlace?.label ?? panelCopy.birth;
    return { ...placeAlone(label, factPlace(places, label)), fact: LifeFact.BIRTH };
  }
  const placed = placedTextOf(person, LifeFact.BIRTH, birth);
  const text = `${placed.text}${placed.after}`.trim();
  const isPlaceAlone = text.length === 0 || text.startsWith(NOTE_START);
  const label = birthLabel(isPlaceAlone ? person : { ...person, birth: text });
  const source = factSource(person, LifeFact.BIRTH);
  const fact = factOf(label, {
    ...placed,
    place: twinPlace(person, label, placed.text) ?? factPlace(places, label, placed.text),
    source,
    sources: sourcesOf(person, LifeFact.BIRTH),
  });
  return { ...factWithOrigin(fact, source), fact: LifeFact.BIRTH };
}

function citationFacts(person: Person): ReadonlyArray<LifeFactText> {
  const isDated = person.shortBirth.length > 0 || (person.shortDeath ?? '').length > 0;
  const mention = isDated ? null : oldestMention(person);
  if (mention == null) {
    return [];
  }
  const words = cardCopy.citedIn(byGender(person.id, cardCopy.citedWords), mention.year);
  return [
    {
      fact: null,
      label: panelCopy.firstMention,
      note: mention.title,
      origins: [{ layout: OriginLayout.PLAIN, proof: null, source: sourceLink(mention.title) }],
      text: words,
      value: plainValue(words),
    },
  ];
}

function deathFacts(person: Person): ReadonlyArray<LifeFactText> {
  const { death, isDeceased } = person;
  const { death: label } = panelCopy;
  const places = placesOf(person, LifeFact.DEATH);
  if (death != null) {
    const placed = placedTextOf(person, LifeFact.DEATH, death);
    const source = factSource(person, LifeFact.DEATH);
    const fact = factOf(label, {
      ...placed,
      place: factPlace(places, label, placed.text),
      source,
      sources: sourcesOf(person, LifeFact.DEATH),
    });
    return [{ ...factWithOrigin(fact, source), fact: LifeFact.DEATH }];
  }
  return isDeceased === true
    ? [{ ...placeAlone(label, factPlace(places, label)), fact: LifeFact.DEATH }]
    : [];
}

export function firstFacts(person: Person): ReadonlyArray<LifeFactText> {
  const { baptism, registry } = person;
  return [
    registry == null
      ? []
      : [
          {
            fact: null,
            label: panelCopy.registry,
            note: '',
            origins: [],
            text: registry,
            value: plainValue(registry),
          },
        ],
    birthFact(person),
    citationFacts(person),
    writtenFacts(person, LifeFact.BAPTISM, panelCopy.baptism, baptism),
  ].flat();
}

export function laterFacts(person: Person, hasMarriages: boolean): ReadonlyArray<LifeFactText> {
  return [
    hasMarriages
      ? [
          writtenFacts(person, LifeFact.MARRIAGE, panelCopy.marriage, person.marriage),
          toldFactsOf(person, LifeFact.LATER_MARRIAGE, panelCopy.laterMarriage),
        ].flat()
      : [],
    deathFacts(person),
    toldFactsOf(person, LifeFact.BURIAL, panelCopy.burial),
  ].flat();
}

function linesOf(facts: ReadonlyArray<LifeFactText>): ReadonlyArray<string> {
  return facts.flatMap(({ label, value }) =>
    isEmptyValue(value) ? [] : [detailLineHtml(label, valueHtml(value))],
  );
}

function placeAlone(label: string, place: FactPlace): Fact {
  const value = place.places.length === 0 ? plainValue(panelCopy.unknownDate) : valueOfPlace(place);
  return { label, note: '', origins: [], text: place.text, value };
}

function placedTextOf(person: Person, fact: LifeFact, text: string): PlacedText {
  const [place] = placesOf(person, fact);
  return placedText(text, place?.place ?? null, placeNames(person));
}

function placeNames({ places = [] }: Person): ReadonlyArray<string> {
  return places.flatMap(({ fact, place }) => (fact == null ? [] : [place]));
}

function placesOf({ places = [] }: Person, fact: LifeFact): ReadonlyArray<PersonPlace> {
  return places.filter((place) => place.fact === fact);
}

function sourcedFact(person: Person, fact: LifeFact, label: string, text: string): LifeFactText {
  const placed = placedTextOf(person, fact, text);
  const content = factOf(label, {
    ...placed,
    place: factPlace(placesOf(person, fact), label, placed.text),
    source: null,
    sources: sourcesOf(person, fact),
  });
  return { ...content, fact };
}

function sourcesOf({ factSources }: Person, fact: LifeFact): ReadonlyArray<string> {
  return factSources?.[fact] ?? [];
}

function toldFactsOf(person: Person, fact: LifeFact, label: string): ReadonlyArray<LifeFactText> {
  const details = (person.details ?? []).filter((detail) => detail.fact === fact);
  const text = details.map((detail) => detail.text).join('; ');
  return [sourcedFact(person, fact, label, text)];
}

function twinPlace(person: Person, label: string, textBefore: string): FactPlace | null {
  const known = twinBirthplace(person);
  if (known == null) {
    return null;
  }
  const { places, twinId } = known;
  const words = twinTexts.likeTwin(byGender(twinId, twinTexts.likeSibling), twinWord(twinId) ?? '');
  return { ...factPlace(places, label, textBefore), reason: words };
}

function writtenFacts(
  person: Person,
  fact: LifeFact.BAPTISM | LifeFact.MARRIAGE,
  label: string,
  text: string | undefined,
): ReadonlyArray<LifeFactText> {
  if (text == null) {
    return toldFactsOf(person, fact, label);
  }
  const written = sourcedFact(person, fact, label, text);
  return [{ ...factWithOrigin(written, factSource(person, fact)), fact }];
}

export type LifeFactText = Fact & ToldFact;

type ToldFact = { fact: LifeFact | null };

import type { Person, PersonDetail, PersonPlace } from '#source/client/family/family-types';
import type { Fact } from '#source/client/panel/facts';
import type { PlacedText } from '#source/client/panel/text-without-places';
import { twinBirthplace } from '#source/client/family/birth-origin';
import { LifeFact } from '#source/client/family/family-types';
import { oldestMention } from '#source/client/family/known-year';
import { byGender } from '#source/client/family/relatives';
import { twinWord } from '#source/client/family/twins';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { birthLabel, factOf, factSource, factWithOrigin } from '#source/client/panel/facts';
import { godparentLines } from '#source/client/panel/godparent-lines';
import { factPlaceHtml } from '#source/client/panel/place-lines';
import { sourceHtml } from '#source/client/panel/source-links';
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

export function factsOf(person: Person, hasMarriages = true): ReadonlyArray<Fact> {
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

function birthFact(person: Person): Fact {
  const { birth } = person;
  const places = placesOf(person, LifeFact.BIRTH);
  const [firstPlace] = places;
  if (birth == null) {
    const label = firstPlace?.label ?? panelCopy.birth;
    const valueHtml = firstPlace == null ? panelCopy.unknownDate : factPlaceHtml(places, label);
    return { label, originsHtml: '', valueHtml };
  }
  const placed = placedTextOf(person, LifeFact.BIRTH, birth);
  const text = `${placed.text}${placed.after}`.trim();
  const isPlaceAlone = text.length === 0 || text.startsWith(NOTE_START);
  const label = birthLabel(isPlaceAlone ? person : { ...person, birth: text });
  const source = factSource(person, LifeFact.BIRTH);
  const fact = factOf(label, {
    ...placed,
    placeHtml:
      twinPlaceHtml(person, label, placed.text) ?? factPlaceHtml(places, label, placed.text),
    source,
    sources: sourcesOf(person, LifeFact.BIRTH),
  });
  return factWithOrigin(fact, source);
}

function citationFacts(person: Person): ReadonlyArray<Fact> {
  const isDated = person.shortBirth.length > 0 || (person.shortDeath ?? '').length > 0;
  const mention = isDated ? null : oldestMention(person);
  if (mention == null) {
    return [];
  }
  const words = cardCopy.citedIn(byGender(person.id, cardCopy.citedWords), mention.year);
  return [
    {
      label: panelCopy.firstMention,
      originsHtml: `<div class="origin">${sourceHtml(mention.title)}</div>`,
      valueHtml: escapedHtml(words),
    },
  ];
}

function deathFacts(person: Person): ReadonlyArray<Fact> {
  const { death, isDeceased } = person;
  const { death: label, unknownDate } = panelCopy;
  const places = placesOf(person, LifeFact.DEATH);
  if (death != null) {
    const placed = placedTextOf(person, LifeFact.DEATH, death);
    const source = factSource(person, LifeFact.DEATH);
    const fact = factOf(label, {
      ...placed,
      placeHtml: factPlaceHtml(places, label, placed.text),
      source,
      sources: sourcesOf(person, LifeFact.DEATH),
    });
    return [factWithOrigin(fact, source)];
  }
  const placeHtml = factPlaceHtml(places, label);
  return isDeceased === true
    ? [{ label, originsHtml: '', valueHtml: placeHtml.length === 0 ? unknownDate : placeHtml }]
    : [];
}

function firstFacts(person: Person): ReadonlyArray<Fact> {
  const { baptism, registry } = person;
  return [
    registry == null
      ? []
      : [{ label: panelCopy.registry, originsHtml: '', valueHtml: escapedHtml(registry) }],
    birthFact(person),
    citationFacts(person),
    writtenFacts(person, LifeFact.BAPTISM, panelCopy.baptism, baptism),
  ].flat();
}

function laterFacts(person: Person, hasMarriages: boolean): ReadonlyArray<Fact> {
  return [
    hasMarriages
      ? [
          writtenFacts(person, LifeFact.MARRIAGE, panelCopy.marriage, person.marriage).map((fact) =>
            factWithOrigin(
              fact,
              person.marriage == null ? null : factSource(person, LifeFact.MARRIAGE),
            ),
          ),
          toldFactsOf(person, LifeFact.LATER_MARRIAGE, panelCopy.laterMarriage),
        ].flat()
      : [],
    deathFacts(person),
    toldFactsOf(person, LifeFact.BURIAL, panelCopy.burial),
  ].flat();
}

function linesOf(facts: ReadonlyArray<Fact>): ReadonlyArray<string> {
  return facts.flatMap(({ label, valueHtml }) =>
    valueHtml.length === 0 ? [] : [detailLineHtml(label, valueHtml)],
  );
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

function sourcedFact(person: Person, fact: LifeFact, label: string, text: string): Fact {
  const placed = placedTextOf(person, fact, text);
  return factOf(label, {
    ...placed,
    placeHtml: factPlaceHtml(placesOf(person, fact), label, placed.text),
    source: null,
    sources: sourcesOf(person, fact),
  });
}

function sourcesOf({ factSources }: Person, fact: LifeFact): ReadonlyArray<string> {
  return factSources?.[fact] ?? [];
}

function toldFactsOf(person: Person, fact: LifeFact, label: string): ReadonlyArray<Fact> {
  const details = (person.details ?? []).filter((detail) => detail.fact === fact);
  const text = details.map((detail) => detail.text).join('; ');
  return [sourcedFact(person, fact, label, text)];
}

function twinPlaceHtml(person: Person, label: string, textBefore: string): string | null {
  const known = twinBirthplace(person);
  if (known == null) {
    return null;
  }
  const { places, twinId } = known;
  const words = twinTexts.likeTwin(byGender(twinId, twinTexts.likeSibling), twinWord(twinId) ?? '');
  return `${factPlaceHtml(places, label, textBefore)}<div class="twin-reason">${escapedHtml(words)}</div>`;
}

function writtenFacts(
  person: Person,
  fact: LifeFact,
  label: string,
  text: string | undefined,
): ReadonlyArray<Fact> {
  if (text == null) {
    return toldFactsOf(person, fact, label);
  }
  return [sourcedFact(person, fact, label, text)];
}

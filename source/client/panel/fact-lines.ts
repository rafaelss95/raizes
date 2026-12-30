import type { Person, PersonDetail, PersonPlace } from '#source/client/family/family-types';
import { knownYearText } from '#source/client/family/card-dates';
import { LifeFact } from '#source/client/family/family-types';
import { firstCitation, knownYear } from '#source/client/family/known-year';
import { YearKind } from '#source/client/family/year-kind';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { birthLabel, factHtml, factSource } from '#source/client/panel/facts';
import { placesHtml } from '#source/client/panel/place-lines';
import { textWithoutPlaces } from '#source/client/panel/text-without-places';
import { panelCopy } from '#source/client/texts/panel-texts';

const NOTE_START = '(';
const toldFacts: ReadonlySet<LifeFact> = new Set([
  LifeFact.BAPTISM,
  LifeFact.BURIAL,
  LifeFact.LATER_MARRIAGE,
  LifeFact.MARRIAGE,
]);

export function factLines(person: Person, hasMarriages = true): ReadonlyArray<string> {
  const { baptism, marriage, registry } = person;
  return [
    registry == null ? [] : [detailLineHtml(panelCopy.registry, escapedHtml(registry))],
    birthLine(person),
    citationLine(person),
    writtenLines(person, LifeFact.BAPTISM, panelCopy.baptism, baptism),
    hasMarriages
      ? [
          writtenLines(person, LifeFact.MARRIAGE, panelCopy.marriage, marriage),
          toldLines(person, LifeFact.LATER_MARRIAGE, panelCopy.laterMarriage),
        ].flat()
      : [],
    deathLines(person),
    toldLines(person, LifeFact.BURIAL, panelCopy.burial),
  ].flat();
}

export function isToldInFact(person: Person, { fact }: PersonDetail): boolean {
  return (
    fact != null &&
    toldFacts.has(fact) &&
    !(fact === LifeFact.MARRIAGE && person.marriage != null) &&
    !(fact === LifeFact.BAPTISM && person.baptism != null)
  );
}

function birthLine(person: Person): string {
  const { birth } = person;
  const places = placesOf(person, LifeFact.BIRTH);
  const [firstPlace] = places;
  if (birth == null) {
    const label = firstPlace?.label ?? panelCopy.birth;
    const value = firstPlace == null ? panelCopy.unknownDate : placesHtml(places, label);
    return detailLineHtml(label, value);
  }
  const text = textWithoutPlaces(birth, placeNames(person));
  const isPlaceAlone = text.length === 0 || text.startsWith(NOTE_START);
  const label = birthLabel(isPlaceAlone ? person : { ...person, birth: text });
  const source = factSource(person, LifeFact.BIRTH);
  return detailLineHtml(label, factHtml({ placesHtml: placesHtml(places, label), source, text }));
}

function citationLine(person: Person): ReadonlyArray<string> {
  const { document = null } = firstCitation(person.id) ?? {};
  const isDated = person.shortBirth.length > 0 || (person.shortDeath ?? '').length > 0;
  const isCited = !isDated && knownYear(person)?.kind === YearKind.CITED;
  return document == null || !isCited
    ? []
    : [
        detailLineHtml(
          panelCopy.firstMention,
          `${escapedHtml(knownYearText(person) ?? '')}<div class="origin">${escapedHtml(document.title)}</div>`,
        ),
      ];
}

function deathLines(person: Person): ReadonlyArray<string> {
  const { death, isDeceased } = person;
  const places = placesHtml(placesOf(person, LifeFact.DEATH), panelCopy.death);
  if (death != null) {
    const source = factSource(person, LifeFact.DEATH);
    const text = textWithoutPlaces(death, placeNames(person));
    return [detailLineHtml(panelCopy.death, factHtml({ placesHtml: places, source, text }))];
  }
  return isDeceased === true
    ? [detailLineHtml(panelCopy.death, `${panelCopy.unknownDate}${places}`)]
    : [];
}

function placeNames({ places = [] }: Person): ReadonlyArray<string> {
  return places.flatMap(({ fact, place }) => (fact == null ? [] : [place]));
}

function placesOf({ places = [] }: Person, fact: LifeFact): ReadonlyArray<PersonPlace> {
  return places.filter((place) => place.fact === fact);
}

function toldLines(person: Person, fact: LifeFact, label: string): ReadonlyArray<string> {
  const details = (person.details ?? []).filter((detail) => detail.fact === fact);
  const places = placesHtml(placesOf(person, fact), label);
  const text = textWithoutPlaces(
    details.map((detail) => detail.text).join('; '),
    placeNames(person),
  );
  const html = factHtml({ placesHtml: places, source: null, text });
  return html.length === 0 ? [] : [detailLineHtml(label, html)];
}

function writtenLines(
  person: Person,
  fact: LifeFact,
  label: string,
  text: string | undefined,
): ReadonlyArray<string> {
  if (text == null) {
    return toldLines(person, fact, label);
  }
  const places = placesHtml(placesOf(person, fact), label);
  const ownText = escapedHtml(textWithoutPlaces(text, placeNames(person)));
  return [detailLineHtml(label, `${ownText}${places}`)];
}

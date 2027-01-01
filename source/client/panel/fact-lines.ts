import type { Person, PersonDetail, PersonPlace } from '#source/client/family/family-types';
import { twinBirthplace } from '#source/client/family/birth-origin';
import { LifeFact } from '#source/client/family/family-types';
import { oldestMention } from '#source/client/family/known-year';
import { byGender } from '#source/client/family/relatives';
import { twinWord } from '#source/client/family/twins';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { birthLabel, factHtml, factSource } from '#source/client/panel/facts';
import { godparentLines } from '#source/client/panel/godparent-lines';
import { placesHtml } from '#source/client/panel/place-lines';
import { sourceHtml } from '#source/client/panel/source-links';
import { textWithoutPlaces } from '#source/client/panel/text-without-places';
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
  const { baptism, marriage, registry } = person;
  return [
    registry == null ? [] : [detailLineHtml(panelCopy.registry, escapedHtml(registry))],
    birthLine(person),
    citationLine(person),
    writtenLines(person, LifeFact.BAPTISM, panelCopy.baptism, baptism),
    godparentLines(person),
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
  return detailLineHtml(
    label,
    factHtml({
      placesHtml: twinPlaceHtml(person, label) ?? placesHtml(places, label),
      source: factSource(person, LifeFact.BIRTH),
      sources: sourcesOf(person, LifeFact.BIRTH),
      text,
    }),
  );
}

function citationLine(person: Person): ReadonlyArray<string> {
  const isDated = person.shortBirth.length > 0 || (person.shortDeath ?? '').length > 0;
  const mention = isDated ? null : oldestMention(person);
  if (mention == null) {
    return [];
  }
  const words = cardCopy.citedIn(byGender(person.id, cardCopy.citedWords), mention.year);
  const source = `<div class="origin">${sourceHtml(mention.title)}</div>`;
  return [detailLineHtml(panelCopy.firstMention, `${escapedHtml(words)}${source}`)];
}

function deathLines(person: Person): ReadonlyArray<string> {
  const { death, isDeceased } = person;
  const places = placesHtml(placesOf(person, LifeFact.DEATH), panelCopy.death);
  if (death != null) {
    const html = factHtml({
      placesHtml: places,
      source: factSource(person, LifeFact.DEATH),
      sources: sourcesOf(person, LifeFact.DEATH),
      text: textWithoutPlaces(death, placeNames(person)),
    });
    return [detailLineHtml(panelCopy.death, html)];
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

function sourcesOf({ factSources }: Person, fact: LifeFact): ReadonlyArray<string> {
  return factSources?.[fact] ?? [];
}

function toldLines(person: Person, fact: LifeFact, label: string): ReadonlyArray<string> {
  const details = (person.details ?? []).filter((detail) => detail.fact === fact);
  const places = placesHtml(placesOf(person, fact), label);
  const text = textWithoutPlaces(
    details.map((detail) => detail.text).join('; '),
    placeNames(person),
  );
  const html = factHtml({
    placesHtml: places,
    source: null,
    sources: sourcesOf(person, fact),
    text,
  });
  return html.length === 0 ? [] : [detailLineHtml(label, html)];
}

function twinPlaceHtml(person: Person, label: string): string | null {
  const known = twinBirthplace(person);
  if (known == null) {
    return null;
  }
  const { places, twinId } = known;
  const words = twinTexts.likeTwin(byGender(twinId, twinTexts.likeSibling), twinWord(twinId) ?? '');
  return `${placesHtml(places, label)}<div class="link-reason">${escapedHtml(words)}</div>`;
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
  const sources = sourcesOf(person, fact);
  const ownText = textWithoutPlaces(text, placeNames(person));
  const html =
    sources.length === 0
      ? `${escapedHtml(ownText)}${places}`
      : factHtml({ placesHtml: places, source: null, sources, text: ownText });
  return [detailLineHtml(label, html)];
}

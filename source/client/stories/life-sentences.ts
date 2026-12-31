import type { StoryFact } from '#source/client/stories/story-facts';
import type { StoryVoice } from '#source/client/stories/story-voice';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { firmLevel, LinkLevel } from '#source/client/family/link-level';
import { byGender, parentIds } from '#source/client/family/relatives';
import { ageAt, factOf, isNative, placeOf } from '#source/client/stories/story-facts';
import { shortName, shortNames } from '#source/client/stories/story-names';
import { nextOf } from '#source/client/stories/story-voice';
import { listedText } from '#source/client/texts/joined-text';
import { cityText, placeText } from '#source/client/texts/region-texts';
import { childOfCouple, storiesTexts, whenText } from '#source/client/texts/stories-texts';

const YEAR_LENGTH = 4;

export function adverbOf({ trust }: StoryFact): string {
  return storiesTexts.adverbs[trust];
}

export function childWords(id: string): string {
  const parents = parentIds(id);
  const [onlyParent = ''] = parents;
  const owner =
    parents.length === 1
      ? byGender(onlyParent, storiesTexts.hisOrHer)
      : storiesTexts.parentsOfWhole;
  const word = byGender(id, storiesTexts.childWords);
  return childOfCouple(word, owner, firmLevel(id));
}

export function deathSentence(id: string, voice: StoryVoice, name = shortName(id)): string | null {
  const death = factOf(id, LifeFact.DEATH);
  if (death == null) {
    return null;
  }
  const age = ageAt(id, personOf(id).death);
  const where = whereText(death, voice);
  return nextOf(
    voice,
    storiesTexts.died({
      adverb: adverbOf(death),
      age: age == null ? '' : storiesTexts.ageOf(age),
      aside: asideOf(death),
      buried: burialText(id, death, voice),
      name,
      when: whenText(death.moment),
      where,
    }),
  );
}

export function deathSentences(
  ids: ReadonlyArray<string>,
  voice: StoryVoice,
): ReadonlyArray<string> {
  const [first, second] = ids.map((id) => plainDeath(id));
  if (first == null || second == null || !isSameDeath(first, second)) {
    return ids.flatMap((id) => deathSentence(id, voice) ?? []);
  }
  const where = whereText(first, voice);
  const when = whenText(first.moment);
  return [storiesTexts.diedTogether(shortNames(ids), adverbOf(first), where, when)];
}

export function lifeClauses(id: string, voice: StoryVoice): string | null {
  const birth = factOf(id, LifeFact.BIRTH);
  const baptism = factOf(id, LifeFact.BAPTISM);
  const clauses = [birth == null ? [] : birthClauses(id, birth, baptism, voice)].flat();
  if (baptism != null) {
    const clause = baptismClause(id, baptism, birth, voice);
    const [text = ''] = clauses.slice(-1);
    if (clause.isInside) {
      clauses.splice(-1, 1, `${text}, ${clause.text}`);
    } else {
      clauses.push(clause.text);
    }
  }
  return clauses.length === 0 ? null : listedText(clauses);
}

export function placeFrom(placeId: string, country: string, voice: StoryVoice): string {
  return placedText(placeOf(placeId).fromText, placeId, country, voice);
}

export function whereText({ country, placeId }: StoryFact, voice: StoryVoice): string {
  return placeId == null ? '' : placedText(placeOf(placeId).inText, placeId, country, voice);
}

export function asideOf({ trust }: StoryFact): string {
  return storiesTexts.asides[trust];
}

function baptismClause(
  id: string,
  baptism: StoryFact,
  birth: StoryFact | null,
  voice: StoryVoice,
): BaptismClause {
  const word = byGender(id, storiesTexts.baptized);
  const adverb = adverbOf(baptism);
  const when = whenText(baptism.moment);
  if (baptism.placeId == null || baptism.placeId !== birth?.placeId) {
    const text = storiesTexts.baptizedIn(word, adverb, whereText(baptism, voice), when);
    return { isInside: false, text: `${text}${asideOf(baptism)}` };
  }
  if (isNative(id)) {
    return { isInside: true, text: storiesTexts.baptizedWhere(word, adverb, when) };
  }
  const isSameMonth = when.length > 0 && whenText(birth.moment) === when;
  const shownWhen = isSameMonth ? storiesTexts.sameMonth : when;
  const text = storiesTexts.baptizedHere(word, adverb, shownWhen);
  return { isInside: false, text: `${text}${asideOf(baptism)}` };
}

function burialText(id: string, death: StoryFact, voice: StoryVoice): string {
  const burial = factOf(id, LifeFact.BURIAL);
  const hasAge = ageAt(id, personOf(id).death) != null;
  return burial?.placeId == null || burial.placeId === death.placeId
    ? ''
    : storiesTexts.buriedIn(byGender(id, storiesTexts.buried), whereText(burial, voice), hasAge);
}

function isSameDeath(one: StoryFact, other: StoryFact): boolean {
  return one.moment === other.moment && one.placeId === other.placeId;
}

function plainDeath(id: string): StoryFact | null {
  const death = factOf(id, LifeFact.DEATH);
  const isPlain =
    death?.trust === LinkLevel.DOCUMENT &&
    ageAt(id, personOf(id).death) == null &&
    factOf(id, LifeFact.BURIAL) == null;
  return isPlain ? death : null;
}

function birthClauses(
  id: string,
  birth: StoryFact,
  baptism: StoryFact | null,
  voice: StoryVoice,
): ReadonlyArray<string> {
  const when = whenText(birth.moment);
  if (!isNative(id) || birth.placeId == null) {
    const where = whereText(birth, voice);
    return [`${storiesTexts.born(adverbOf(birth), where, when)}${asideOf(birth)}`];
  }
  const isYearInBaptism =
    storiesTexts.isLoose(birth.moment) &&
    baptism?.moment.slice(-YEAR_LENGTH) === birth.moment.slice(-YEAR_LENGTH);
  const isAlive = personOf(id).isDeceased !== true;
  const from = placeFrom(birth.placeId, birth.country, voice);
  const nativeAdverb = birth.isProbablePlace ? storiesTexts.adverbs[LinkLevel.PROBABLE] : '';
  const native = storiesTexts.native(from, nativeAdverb, isAlive);
  return when.length === 0 || isYearInBaptism
    ? [`${native}${when.length === 0 ? asideOf(birth) : ''}`]
    : [`${storiesTexts.born(adverbOf(birth), '', when)}${asideOf(birth)}`, native];
}

function placedText(
  text: string,
  placeId: string,
  country: string,
  { places }: StoryVoice,
): string {
  const isKnown = places.has(placeId);
  places.add(placeId);
  const { name, state } = placeOf(placeId);
  const isAbroad = country !== name && country !== storiesTexts.homeCountry;
  const region = state.length === 0 && isAbroad ? country : state;
  const city = cityText(text, name, region);
  return isKnown || city !== text ? city : placeText(text, region);
}

type BaptismClause = { isInside: boolean; text: string };

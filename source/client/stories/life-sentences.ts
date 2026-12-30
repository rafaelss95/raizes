import type { StoryFact } from '#source/client/stories/story-facts';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { firmLevel, LinkLevel } from '#source/client/family/link-level';
import { byGender, parentIds } from '#source/client/family/relatives';
import { ageAt, factOf, isNative, placeOf } from '#source/client/stories/story-facts';
import { shortName } from '#source/client/stories/story-names';
import {
  capitalized,
  childOfCouple,
  fromPlaceText,
  listedText,
  storiesTexts,
  whenText,
} from '#source/client/texts/stories-texts';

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

export function deathSentence(
  id: string,
  said: SaidPlaces,
  subject = `${shortName(id)} `,
): string | null {
  const death = factOf(id, LifeFact.DEATH);
  if (death == null) {
    return null;
  }
  const burial = factOf(id, LifeFact.BURIAL);
  const age = ageAt(id, personOf(id).death);
  const text = storiesTexts.died(
    adverbOf(death),
    whereText(death, said),
    whenText(death.moment),
    age == null ? '' : storiesTexts.ageOf(age),
  );
  const isElsewhere = burial?.placeId != null && burial.placeId !== death.placeId;
  const buried = isElsewhere
    ? storiesTexts.buriedIn(byGender(id, storiesTexts.buried), whereText(burial, said), age != null)
    : '';
  const ending = `${buried}${asideOf(death)}`;
  const verb = subject.length === 0 ? capitalized(text) : text;
  return `${subject}${verb}${ending}.`;
}

export function lifeClauses(id: string, said: SaidPlaces): string | null {
  const birth = factOf(id, LifeFact.BIRTH);
  const baptism = factOf(id, LifeFact.BAPTISM);
  const clauses = [birth == null ? [] : birthClauses(id, birth, baptism, said)].flat();
  if (baptism != null) {
    const clause = baptismClause(id, baptism, birth, said);
    const [text = ''] = clauses.slice(-1);
    if (clause.isInside) {
      clauses.splice(-1, 1, `${text}, ${clause.text}`);
    } else {
      clauses.push(clause.text);
    }
  }
  return clauses.length === 0 ? null : listedText(clauses);
}

export function placeFrom(placeId: string, country: string, said: SaidPlaces): string {
  return fromPlaceText(placeOf(placeId).fromText, placeAside(placeId, country, said));
}

export function whereText({ country, placeId }: StoryFact, said: SaidPlaces): string {
  return placeId == null
    ? ''
    : fromPlaceText(placeOf(placeId).inText, placeAside(placeId, country, said));
}

function asideOf({ trust }: StoryFact): string {
  return storiesTexts.asides[trust];
}

function baptismClause(
  id: string,
  baptism: StoryFact,
  birth: StoryFact | null,
  said: SaidPlaces,
): BaptismClause {
  const word = byGender(id, storiesTexts.baptized);
  const adverb = adverbOf(baptism);
  const when = whenText(baptism.moment);
  if (baptism.placeId == null || baptism.placeId !== birth?.placeId) {
    const text = storiesTexts.baptizedIn(word, adverb, whereText(baptism, said), when);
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

function birthClauses(
  id: string,
  birth: StoryFact,
  baptism: StoryFact | null,
  said: SaidPlaces,
): ReadonlyArray<string> {
  const when = whenText(birth.moment);
  if (!isNative(id) || birth.placeId == null) {
    const where = whereText(birth, said);
    return [`${storiesTexts.born(adverbOf(birth), where, when)}${asideOf(birth)}`];
  }
  const isYearInBaptism =
    storiesTexts.isLoose(birth.moment) &&
    baptism?.moment.slice(-YEAR_LENGTH) === birth.moment.slice(-YEAR_LENGTH);
  const isAlive = personOf(id).isDeceased !== true;
  const from = placeFrom(birth.placeId, birth.country, said);
  const nativeAdverb = birth.isProbablePlace ? storiesTexts.adverbs[LinkLevel.PROBABLE] : '';
  const native = storiesTexts.native(from, nativeAdverb, isAlive);
  return when.length === 0 || isYearInBaptism
    ? [`${native}${when.length === 0 ? asideOf(birth) : ''}`]
    : [`${storiesTexts.born(adverbOf(birth), '', when)}${asideOf(birth)}`, native];
}

function placeAside(placeId: string, country: string, said: SaidPlaces): string {
  const isKnown = said.has(placeId);
  said.add(placeId);
  const { name, state } = placeOf(placeId);
  const isAbroad = country !== name && country !== storiesTexts.homeCountry;
  const aside = state.length === 0 && isAbroad ? country : state;
  return isKnown ? '' : aside;
}

type BaptismClause = { isInside: boolean; text: string };

export type SaidPlaces = Set<string>;

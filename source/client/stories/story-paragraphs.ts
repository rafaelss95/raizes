import type { SaidPlaces } from '#source/client/stories/life-sentences';
import type { Sentences } from '#source/client/stories/person-sentences';
import type { Line } from '#source/client/stories/story-lines';
import { branchName } from '#source/client/family/branches';
import { personOf } from '#source/client/family/family-store';
import { byGender, siblingsWithoutParents } from '#source/client/family/relatives';
import {
  childrenSentences,
  laterMarriageSentences,
  marriageSentence,
} from '#source/client/stories/couple-sentences';
import { deathSentence } from '#source/client/stories/life-sentences';
import { introduction, livesOf, partnerSentences } from '#source/client/stories/person-sentences';
import { countriesOf } from '#source/client/stories/story-facts';
import { hasOwnLine, otherParent, partnerInBranch } from '#source/client/stories/story-lines';
import { fullName, fullNames, shortName } from '#source/client/stories/story-names';
import { storiesTexts } from '#source/client/texts/stories-texts';

export function lineParagraphs(line: Line, branchId: string): ReadonlyArray<string> {
  const said: SaidPlaces = new Set();
  const [opening = [], ...others] = line.people.map((id, index) => {
    const generation = { id, index, line, partnerId: partnerOf(line, index), said };
    return [
      index === 0 ? firstSentences(generation) : nextSentences(generation),
      index === line.people.length - 1 ? endSentences(generation, branchId) : [],
    ].flat();
  });
  const [second = [], ...rest] = others;
  const paragraphs =
    opening.length === 1 ? [[opening, second].flat(), ...rest] : [opening, second, ...rest];
  return paragraphs.flatMap((sentences) => (sentences.length === 0 ? [] : [sentences.join(' ')]));
}

function deaths(ids: ReadonlyArray<string>, said: SaidPlaces): Sentences {
  return ids.flatMap((id) => deathSentence(id, said) ?? []);
}

function endSentences({ id, line, partnerId }: Generation, branchId: string): Sentences {
  if (line.partnerId != null) {
    return [storiesTexts.joinsLine(fullName(line.partnerId))];
  }
  const siblings = siblingsWithoutParents(id);
  const partner = partnerInBranch(id);
  return [
    siblings.length === 0 ? [] : [siblingsSentence(id, siblings)],
    partner == null || partnerId == null
      ? []
      : [
          storiesTexts.joinsBranch(
            branchName(branchId),
            partner.branchName,
            fullName(partner.partnerId),
          ),
        ],
  ].flat();
}

function firstSentences(generation: Generation): Sentences {
  const { id, partnerId, said } = generation;
  const isPartnerHere = isToldHere(generation);
  const isAlone = generation.line.people.length === 1;
  const couplePartner = isAlone ? null : partnerId;
  const here = [id, isPartnerHere ? (partnerId ?? []) : []].flat();
  return [
    storiesTexts.begins(fullNames([id, couplePartner ?? []].flat())),
    livesOf(here, said),
    partnerId == null ? [] : (marriageSentence(id, partnerId, said) ?? []),
    ownLineSentences(couplePartner),
    partnerId == null ? [] : childrenSentences(id, partnerId, isAlone),
    laterMarriageSentences(id, said),
    deaths(here, said),
  ].flat();
}

function firstInCountrySentences({ id, index, line: { people } }: Generation): Sentences {
  const countriesAt = (position: number): ReadonlyArray<string> => {
    const each = people[position];
    return each == null ? [] : countriesOf(personOf(each));
  };
  const parent = countriesAt(index - 1);
  const older = people.slice(0, index).flatMap((_id, position) => countriesAt(position));
  const isFirst =
    parent.length > 0 &&
    !older.includes(storiesTexts.homeCountry) &&
    countriesAt(index).includes(storiesTexts.homeCountry);
  return isFirst ? [storiesTexts.firstInCountry(shortName(id))] : [];
}

function isToldHere({ id, line, partnerId }: Generation): boolean {
  return partnerId != null && !hasOwnLine(partnerId) && line.people.at(-1) !== id;
}

function nextSentences(generation: Generation): Sentences {
  const { id, partnerId, said } = generation;
  const isPartnerHere = isToldHere(generation);
  const start = [introduction(id, said), firstInCountrySentences(generation)].flat();
  if (partnerId == null) {
    const later = laterMarriageSentences(id, said);
    const subject = later.length === 0 ? '' : undefined;
    return [start, later, deathSentence(id, said, subject) ?? []].flat();
  }
  const marriage = marriageSentence(id, partnerId, said);
  const children = childrenSentences(id, partnerId, marriage == null);
  const partner = isPartnerHere
    ? partnerSentences(partnerId, said)
    : ownLineSentences(generation.line.people.at(-1) === id ? null : partnerId);
  return [
    start,
    marriage == null ? [children, partner].flat() : [marriage, partner, children].flat(),
    laterMarriageSentences(id, said),
    deaths([id, isPartnerHere ? partnerId : []].flat(), said),
  ].flat();
}

function ownLineSentences(partnerId: string | null): Sentences {
  return partnerId == null || !hasOwnLine(partnerId)
    ? []
    : [storiesTexts.ownPart(shortName(partnerId))];
}

function siblingsSentence(id: string, siblings: ReadonlyArray<string>): string {
  const [onlySibling = ''] = siblings;
  const word =
    siblings.length === 1
      ? byGender(onlySibling, storiesTexts.siblingWords)
      : storiesTexts.siblingsWord;
  return storiesTexts.siblings(shortName(id), word, fullNames(siblings));
}

function partnerOf({ partnerId, people }: Line, index: number): string | null {
  const id = people[index] ?? '';
  const childId = people[index + 1];
  if (childId != null) {
    return otherParent(childId, id);
  }
  return partnerId == null ? (partnerInBranch(id)?.partnerId ?? null) : null;
}

type Generation = {
  id: string;
  index: number;
  line: Line;
  partnerId: string | null;
  said: SaidPlaces;
};

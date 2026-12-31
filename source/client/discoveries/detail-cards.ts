import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { Person } from '#source/client/family/family-types';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { deceasedPeople } from '#source/client/discoveries/life-records';
import { family } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { listedText } from '#source/client/texts/stories-texts';

const AFTER_RANK_PATTERN = /^[-\p{Letter}]/u;
const BOOK_PATTERN = /\(Genealogia Paulistana\)/u;
const HEAD_PATTERN =
  /^(?<head>[^(,.]+)(?:, (?<detail>[^(.]+?))?(?: ?\((?<source>[^)]+)\))?(?:\.\s*|$)(?<rest>.*)$/su;
const HEAD_END_PATTERN = /[(,.]/u;
const LISTED_NAME_COUNT = 2;
const NICKNAME_PATTERN = /^(?<nickname>[^.,]+)(?<doubt>, provável)?(?:\.\s*|$)(?<rest>.*)$/su;
const SENTENCE_PATTERN = /(?<=\.)\s+(?=\p{Uppercase_Letter})/u;
const { details } = discoveriesTexts;

export function nicknameCards(): ReadonlyArray<DiscoveryCard> {
  return toldDetails(family().people, details.nickname).map(({ person, text }) => {
    const { doubt, nickname = text, rest = '' } = NICKNAME_PATTERN.exec(text)?.groups ?? {};
    return cardOf({
      label: nickname,
      personIds: [person.id],
      text: rest,
      title: person.name,
      warnings: doubt == null ? [] : [details.probableNickname],
    });
  });
}

export function workCards(): ReadonlyArray<DiscoveryCard> {
  return [professionCards(), rankCards(), officeCards()].flat();
}

function officeCards(): ReadonlyArray<DiscoveryCard> {
  return toldDetails(deceasedPeople(), details.office).map(({ label, person, text }) =>
    cardOf({
      label,
      personIds: [person.id],
      text,
      title: person.name,
      warnings: BOOK_PATTERN.test(text) ? [details.bookOffice] : [],
    }),
  );
}

function opensWithRank(sentence: string, rank: string): boolean {
  const told = details.withoutEarlier(sentence).toLowerCase();
  return told.startsWith(rank.toLowerCase()) && !AFTER_RANK_PATTERN.test(told.slice(rank.length));
}

function professionCards(): ReadonlyArray<DiscoveryCard> {
  return toldDetails(deceasedPeople(), details.profession).map(({ person, text }) => {
    const { detail, head = text, rest = '', source } = HEAD_PATTERN.exec(text)?.groups ?? {};
    const texts = [
      detail == null ? '' : details.explanation(detail),
      source == null ? '' : details.source(source),
      rest,
    ];
    return cardOf({
      label: head.trim(),
      personIds: [person.id],
      text: texts.filter((part) => part.length > 0).join(' '),
      title: person.name,
    });
  });
}

function rankCards(): ReadonlyArray<DiscoveryCard> {
  const holders = toldDetails(deceasedPeople(), details.rank).map(({ person, text }) => ({
    held: highestRank(text),
    person,
  }));
  const orderOf = ({ rank }: RankGroup): number => details.ranks.indexOf(rank);
  return [...groupedBy(holders, ({ held }) => held.rank)]
    .map(([rank, group]) => ({ group, rank }))
    .toSorted((one, other) => orderOf(one) - orderOf(other))
    .map(({ group, rank }) => {
      const fromBook = group.flatMap(({ held, person }) => (held.isFromBook ? [person.name] : []));
      return cardOf({
        label: rank,
        personIds: group.map(({ person }) => person.id),
        title: groupTitle(group.map(({ person }) => person.name)),
        warnings: fromBook.length === 0 ? [] : [details.bookRank(listedText(fromBook))],
      });
    });
}

function groupTitle(names: ReadonlyArray<string>): string {
  return names.length > LISTED_NAME_COUNT
    ? discoveriesTexts.peopleCount(names.length)
    : listedText(names);
}

function highestRank(text: string): HeldRank {
  const sentences = text.split(SENTENCE_PATTERN);
  const held = details.ranks.flatMap((rank) => {
    const sentence = sentences.find((told) => opensWithRank(told, rank));
    return sentence == null ? [] : [{ isFromBook: BOOK_PATTERN.test(sentence), rank }];
  });
  const [head = text] = text.split(HEAD_END_PATTERN);
  return held.at(0) ?? { isFromBook: BOOK_PATTERN.test(text), rank: head.trim() };
}

function toldDetails(
  people: ReadonlyArray<Person>,
  labelPattern: RegExp,
): ReadonlyArray<ToldDetail> {
  return people.flatMap((person) =>
    (person.details ?? []).flatMap(({ label, text }) =>
      labelPattern.test(label) ? [{ label, person, text }] : [],
    ),
  );
}

type HeldRank = { isFromBook: boolean; rank: string };

type RankGroup = { group: ReadonlyArray<RankHolder>; rank: string };

type RankHolder = { held: HeldRank; person: Person };

type ToldDetail = { label: string; person: Person; text: string };

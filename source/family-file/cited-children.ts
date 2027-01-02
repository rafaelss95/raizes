import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Discovery } from '#source/client/family/family-types';
import type { RecordedDocument, RecordedFamily } from '#source/family-file/recorded-family';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { listedText } from '#source/client/texts/joined-text';
import { recordedTexts } from '#source/client/texts/recorded-texts';
import { greatest } from '#source/domain/extremes';
import { namesOf, parentsOf, treeIdsOf } from '#source/family-file/recorded-family';
import { firstNameOf } from '#source/family-file/written-names';

const PARENT_COUNT = 2;
const LAST_OPEN_YEAR = 1920;
const { children } = recordedTexts;

export function childrenDiscoveries(recorded: RecordedFamily): ReadonlyArray<Discovery> {
  const cited = recorded.documents.flatMap((document) =>
    numberFrom(document.year) <= LAST_OPEN_YEAR ? citedChildren(document, recorded) : [],
  );
  const known = treeChildren(recorded);
  const couples = [...groupedBy([known, cited].flat(), ({ parents }) => parents)].map(
    ([parents, ofCouple]) => ({ children: distinctChildren(ofCouple), ofCouple, parents }),
  );
  const most = greatest(couples.map((couple) => couple.children.length));
  return couples.flatMap((couple) =>
    couple.children.length === most ? [coupleDiscovery(couple, recorded)] : [],
  );
}

function citedChildren(
  { id, record, year }: RecordedDocument,
  recorded: RecordedFamily,
): ReadonlyArray<CitedChild> {
  return record.people.flatMap((person) => {
    const parentIds = treeIdsOf(parentsOf(person, record), recorded);
    return parentIds.length === PARENT_COUNT
      ? [childOf(person.name, parentIds, recorded, { documentId: id, year })]
      : [];
  });
}

function childOf(
  name: string,
  parentIds: ReadonlyArray<string>,
  { names }: RecordedFamily,
  source: ChildSource,
): CitedChild {
  const first = firstNameOf(name);
  return {
    ...source,
    key: names.keyOf(first),
    name: names.read(first),
    parents: parentIds.toSorted().join(' '),
  };
}

function coupleDiscovery(
  { children: named, ofCouple, parents }: CitedCouple,
  recorded: RecordedFamily,
): Discovery {
  const parentIds = parents
    .split(' ')
    .toSorted((one, other) => fatherWeight(one, recorded) - fatherWeight(other, recorded));
  const sources = ofCouple.filter(({ year }) => year.length > 0);
  const years = [...new Set(sources.map(({ year }) => year))].toSorted();
  return {
    documentIds: [...new Set(sources.map(({ documentId }) => documentId))],
    id: `children-${parentIds.join('-')}`,
    label: children.label,
    personIds: parentIds,
    text: years.length === 0 ? '' : children.cited(listedText(years), listedText(named)),
    title: children.title(listedText(namesOf(parentIds, recorded)), named.length),
    topic: DiscoveryTopic.LIFE,
    ...(years.length > 0 && { warning: children.warning }),
  };
}

function distinctChildren(cited: ReadonlyArray<CitedChild>): ReadonlyArray<string> {
  return [...groupedBy(cited, ({ key }) => key).values()]
    .flatMap((namesakes) => {
      const bySource = groupedBy(namesakes, ({ documentId }) => documentId);
      const [largest = []] = [...bySource.values()].toSorted(
        (one, other) => other.length - one.length,
      );
      const name = largest.at(0)?.name ?? '';
      return largest.map((_child, index) => ({ index, name }));
    })
    .toSorted((one, other) => one.name.localeCompare(other.name) || one.index - other.index)
    .map(({ index, name }) => (index === 0 ? name : recordedTexts.house.another(name)));
}

function fatherWeight(personId: string, { stored }: RecordedFamily): number {
  return stored.people.some(({ father }) => father === personId) ? 0 : 1;
}

function treeChildren(recorded: RecordedFamily): ReadonlyArray<CitedChild> {
  const { byId, stored } = recorded;
  return stored.people.flatMap(({ father, isDeceased, mother, name }) => {
    const parentIds = [father, mother].flatMap((id) => id ?? []);
    const isPast = [isDeceased, ...parentIds.map((id) => byId.get(id)?.isDeceased)].every(Boolean);
    return parentIds.length === PARENT_COUNT && isPast
      ? [childOf(name, parentIds, recorded, { documentId: '', year: '' })]
      : [];
  });
}

type ChildSource = { documentId: string; year: string };

type CitedChild = { documentId: string; key: string; name: string; parents: string; year: string };

type CitedCouple = {
  children: ReadonlyArray<string>;
  ofCouple: ReadonlyArray<CitedChild>;
  parents: string;
};

import type { Discovery, Family } from '#source/client/family/family-types';
import { DiscoveryTopic } from '#source/client/family/family-types';

const documentedTopics = new Set<DiscoveryTopic>([DiscoveryTopic.CRIME, DiscoveryTopic.SLAVERY]);
const livingTopics = new Set<DiscoveryTopic>([DiscoveryTopic.NICKNAME]);

export function discoveryProblems({
  discoveries = [],
  documents,
  people,
}: Family): ReadonlyArray<string> {
  const documentIds = new Set(documents.map(({ id }) => id));
  const deceasedIds = new Set(
    people.flatMap(({ id, isDeceased }) => (isDeceased === true ? [id] : [])),
  );
  const personIds = new Set(people.map(({ id }) => id));
  return discoveries.flatMap((discovery, index) => {
    const knownIds = livingTopics.has(discovery.topic) ? personIds : deceasedIds;
    const place = `Discovery ${String(index + 1)} of the family data`;
    return [
      discovery.personIds.every((id) => knownIds.has(id))
        ? []
        : `${place} is about someone who is not a deceased person of the tree`,
      discovery.documentIds.every((id) => documentIds.has(id))
        ? []
        : `${place} has an unknown document`,
      isUndocumented(discovery) ? `${place} needs a person and a document` : [],
    ].flat();
  });
}

function isUndocumented({ documentIds, personIds, topic }: Discovery): boolean {
  return documentedTopics.has(topic) && (documentIds.length === 0 || personIds.length === 0);
}

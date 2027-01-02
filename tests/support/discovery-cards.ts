import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { DiscoveryTopic, Family, Person } from '#source/client/family/family-types';
import { setViewer } from '#source/client/app/viewer';
import { discoverySections } from '#source/client/discoveries/discovery-sections';
import { discoveryTabs } from '#source/client/discoveries/discovery-tabs';
import { setFamily } from '#source/client/family/family-store';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { discoveryFamilyWith } from '#tests/support/discovery-family';

const { topics, weakKinship } = discoveriesTexts;
const KINSHIP_START = weakKinship.slice(0, weakKinship.indexOf(' com '));

export function cardLabeled(
  topic: DiscoveryTopic,
  label: string,
  changes: PersonChanges = {},
): DiscoveryCard | undefined {
  return cardsOf(topic, changes).find((card) => card.label === label);
}

export function cardsOf(
  topic: DiscoveryTopic,
  changes: PersonChanges = {},
  others: Partial<Family> = {},
): ReadonlyArray<DiscoveryCard> {
  const loaded = discoveryFamilyWith(others);
  const people = loaded.people.map((person) =>
    Object.assign(structuredClone(person), changes[person.id]),
  );
  setFamily({ ...loaded, people });
  setViewer(null);
  const sections = discoveryTabs.flatMap((tab) => discoverySections(tab));
  const cards = sections.find(({ title }) => title === topics[topic])?.cards ?? [];
  return cards.map((card) => {
    const warnings = card.warnings.filter((warning) => !warning.startsWith(KINSHIP_START));
    return Object.assign(structuredClone(card), { warnings });
  });
}

type PersonChanges = Readonly<Record<string, Partial<Person>>>;

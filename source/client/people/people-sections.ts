import type { Person } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { normalizedText } from '#source/client/family/names';

export function peopleSections(
  people: ReadonlyArray<Person>,
  viewerId: string | null,
): PeopleSections {
  const others = people.filter(({ id }) => id !== viewerId);
  return {
    byInitial: [...groupedBy(others, ({ name }) => initialOf(name))].map(([initial, listed]) => ({
      initial,
      people: listed,
    })),
    viewerPeople: people.filter(({ id }) => id === viewerId),
  };
}

function initialOf(name: string): string {
  return normalizedText(name).charAt(0).toUpperCase();
}

type InitialSection = { initial: string; people: ReadonlyArray<Person> };

type PeopleSections = {
  byInitial: ReadonlyArray<InitialSection>;
  viewerPeople: ReadonlyArray<Person>;
};

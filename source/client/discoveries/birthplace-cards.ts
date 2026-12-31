import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { Person } from '#source/client/family/family-types';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { deceasedPeople } from '#source/client/discoveries/life-records';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { isWeakLinkBetween, LinkLevel, levelOf } from '#source/client/family/link-level';
import { childIds } from '#source/client/family/relatives';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { Country } from '#source/client/texts/origin-texts';
import { listedText } from '#source/client/texts/stories-texts';

const NATIVE_PATTERN = /natural d[aeo]s? (?<place>[^()]+?)(?: \(|$)/iu;
const SEPARATOR = ', ';
const foreignNames = new Set<string>(
  Object.values(Country).filter((country) => country !== Country.BRAZIL),
);
const homeNames = new Set<string>([Country.BRAZIL]);

export function birthplaceCards(): ReadonlyArray<DiscoveryCard> {
  const born = deceasedPeople().flatMap((person) => {
    const birthplace = birthplaceOf(person);
    return birthplace == null || !isAbroad(birthplace) ? [] : [{ ...birthplace, person }];
  });
  return [...groupedBy(born, ({ place }) => place)].map(([place, group]) => {
    const people = group.map(({ person }) => person);
    const doubted = group.flatMap(({ isProbable, person }) => (isProbable ? [person.name] : []));
    return cardOf({
      label: `${place.slice(0, 1).toUpperCase()}${place.slice(1)}`,
      personIds: people.map(({ id }) => id),
      text: parentTexts(people).join(' '),
      title: listedText(people.map(({ name }) => name)),
      warnings:
        doubted.length === 0 ? [] : [discoveriesTexts.probableBirthplace(listedText(doubted))],
    });
  });
}

function birthplaceOf(person: Person): Birthplace | null {
  const { birthProof, proof } = person;
  const isWeakProof = levelOf(birthProof ?? proof) === LinkLevel.PROBABLE;
  const told = person.places?.find(({ fact }) => fact === LifeFact.BIRTH);
  if (told != null) {
    const { isProbable = false, place } = told;
    return { isProbable: isProbable || isWeakProof, isWritten: true, place };
  }
  const { place } = NATIVE_PATTERN.exec(person.birth ?? '')?.groups ?? {};
  return place == null ? null : { isProbable: isWeakProof, isWritten: false, place };
}

function firmChildId({ id }: Person): string | null {
  const child = childIds(id).find(
    (childId) => personOf(childId).isDeceased === true && !isWeakLinkBetween(id, childId),
  );
  return child ?? null;
}

function isAbroad({ isWritten, place }: Birthplace): boolean {
  const country = place.split(SEPARATOR).at(-1) ?? '';
  return isWritten ? !homeNames.has(country) : foreignNames.has(country);
}

function parentTexts(people: ReadonlyArray<Person>): ReadonlyArray<string> {
  return [...groupedBy(people, firmChildId)].flatMap(([childId, parents]) =>
    childId == null
      ? []
      : [
          discoveriesTexts.parentsOf(
            parents,
            listedText(parents.map(({ name }) => name)),
            personOf(childId).name,
          ),
        ],
  );
}

type Birthplace = { isProbable: boolean; isWritten: boolean; place: string };

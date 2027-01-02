import { viewState } from '#source/client/app/view-state';
import { countedWord } from '#source/client/family/count-words';
import { familySide } from '#source/client/family/family-side';
import { personOf } from '#source/client/family/family-store';
import { FamilySide, Sex } from '#source/client/family/family-types';
import { kinshipOf } from '#source/client/family/kinship';
import { firstName } from '#source/client/family/names';
import {
  ancestorDepths,
  byGender,
  childIds,
  coupleIds,
  descendantDepths,
  parentIds,
  idsInBirthOrder,
} from '#source/client/family/relatives';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { numberedKinship } from '#source/client/texts/kinship-words';
import { viewCopy } from '#source/client/texts/view-texts';
import { partnerNote } from '#source/client/views/union-words';

const WORD_SEPARATOR = ' ';

export function directRelatives(rootId: string): ReadonlySet<string> {
  return new Set([[...ancestorDepths(rootId).keys()], [...descendantDepths(rootId).keys()]].flat());
}

export function familyGroups(
  ids: ReadonlyArray<string>,
  direct: ReadonlySet<string>,
): ReadonlyArray<FamilyGroup> {
  const { families, partners } = familiesOf(ids);
  return [...families.values()]
    .map((family) => groupOf(family, partners, direct))
    .toSorted(
      (one, other) =>
        Number(other.isDirect) - Number(one.isDirect) ||
        Number(one.side === FamilySide.MOTHER) - Number(other.side === FamilySide.MOTHER) ||
        other.people.length - one.people.length,
    );
}

function familiesOf(ids: ReadonlyArray<string>): Families {
  const families = new Map<string, FamilyMembers>();
  const partners = new Map<string, string[]>();
  const shownIds = new Set(ids);
  const addMember = (key: string, id: string, childId: string | null): void => {
    const family = families.get(key) ?? { childId, members: [], parents: parentIds(id) };
    family.members.push(id);
    families.set(key, family);
  };
  for (const id of ids.filter((person) => parentIds(person).length > 0)) {
    addMember(parentIds(id).join('+'), id, null);
  }
  for (const id of ids.filter((person) => parentIds(person).length === 0)) {
    const partner = coupleIds(id).find(
      (candidate) => shownIds.has(candidate) && parentIds(candidate).length > 0,
    );
    if (partner == null) {
      const [childId = null] = childIds(id);
      addMember(childId == null ? `single:${id}` : `parents:${childId}`, id, childId);
    } else {
      const ofPartner = partners.get(partner) ?? [];
      ofPartner.push(id);
      partners.set(partner, ofPartner);
    }
  }
  return { families, partners };
}

function groupOf(
  family: FamilyMembers,
  partners: ReadonlyMap<string, ReadonlyArray<string>>,
  direct: ReadonlySet<string>,
): FamilyGroup {
  const { members } = family;
  const sorted = [
    members.filter((id) => direct.has(id)),
    idsInBirthOrder(members.filter((id) => !direct.has(id))),
  ].flat();
  const partnersOf = (id: string): ReadonlyArray<string> => partners.get(id) ?? [];
  const directPartners = sorted.flatMap((id) =>
    partnersOf(id).filter((partner) => direct.has(partner)),
  );
  const [first = viewState.rootId] = sorted;
  return {
    isDirect: members.some((id) => direct.has(id)),
    origin: originOf(family, directPartners.length > 0),
    people: sorted.flatMap((id) => [
      { id, note: '' },
      ...partnersOf(id).map((partner) => ({ id: partner, note: partnerNote(id, partner) })),
    ]),
    side: familySide(first),
    title: groupTitle([sorted, directPartners].flat(), direct),
  };
}

function groupTitle(ids: ReadonlyArray<string>, direct: ReadonlySet<string>): string {
  const labels = ids.flatMap((id) => (direct.has(id) ? [kinshipText(id)] : []));
  const others = ids.filter((id) => !direct.has(id));
  return viewCopy.sentence(others.length === 0 ? labels : [...labels, sharedLabel(others)]);
}

function kinshipText(id: string): string {
  return numberedKinship(kinshipOf(viewState.rootId, id));
}

function originOf(
  { childId, members, parents }: FamilyMembers,
  hasDirectPartner: boolean,
): string | null {
  const [first] = members;
  if (first == null) {
    return null;
  }
  if (childId != null) {
    const word = members.length > 1 ? viewCopy.parents : byGender(first, viewCopy.parent);
    return viewCopy.ofPerson(word, firstName(childId));
  }
  if (parents.length === 0) {
    return null;
  }
  const owner =
    members.length === 1 && hasDirectPartner ? viewCopy.isOwnerOf(firstName(first)) : '';
  const names = viewCopy.joined(parents.map((parent) => firstName(parent)));
  return `${owner}${viewCopy.ofPerson(countedWord(members, ...viewCopy.children), names)}`;
}

function sharedLabel(ids: ReadonlyArray<string>): string {
  const [first = viewState.rootId] = ids;
  const model = ids.find((id) => personOf(id).sex === Sex.MALE) ?? first;
  const label = kinshipText(model).replace(
    kinshipCopy.cousin.unknownSex,
    kinshipCopy.cousin.masculine,
  );
  const [word = '', ...rest] = label.split(WORD_SEPARATOR);
  const plural = viewCopy.pluralWord(word);
  if (ids.length === 1 || plural == null) {
    return label;
  }
  const ending = rest.join(WORD_SEPARATOR);
  const isShared = ids.every(
    (id) => kinshipText(id).split(WORD_SEPARATOR).slice(1).join(WORD_SEPARATOR) === ending,
  );
  return isShared ? [plural, ...rest].join(WORD_SEPARATOR) : plural;
}

type Families = {
  families: ReadonlyMap<string, FamilyMembers>;
  partners: ReadonlyMap<string, ReadonlyArray<string>>;
};

export type FamilyGroup = {
  isDirect: boolean;
  origin: string | null;
  people: ReadonlyArray<GroupPerson>;
  side: FamilySide | null;
  title: string;
};

type FamilyMembers = { childId: string | null; members: string[]; parents: ReadonlyArray<string> };

export type GroupPerson = { id: string; note: string };

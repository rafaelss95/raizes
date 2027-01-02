import type { CitedPerson } from '#source/client/family/document-record';
import type {
  Discovery,
  DocumentLine,
  DocumentPassage,
  Family,
  FamilyDocument,
  Godparent,
  Hypothesis,
  Person,
} from '#source/client/family/family-types';
import { Evidence, Proof } from '#source/client/family/family-types';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export function familyWithout(family: Family, goneIds: ReadonlySet<string>): Family {
  if (goneIds.size === 0) {
    return family;
  }
  const names = new Map(family.people.map(({ id, name }) => [id, name]));
  const people = family.people.flatMap((person) =>
    goneIds.has(person.id) ? [] : [personWithout(person, goneIds, names)],
  );
  const documents = family.documents.flatMap((familyDocument) =>
    isOnlyOf(goneIds, [familyDocument.ownerIds, familyDocument.people].flat())
      ? []
      : [documentWithout(familyDocument, goneIds)],
  );
  const hypotheses = family.hypotheses.flatMap((hypothesis) =>
    isOnlyOf(goneIds, hypothesis.personIds ?? []) ? [] : [hypothesisWithout(hypothesis, goneIds)],
  );
  const kept = { ...family, documents, hypotheses, people };
  const branches = family.branches.flatMap((branch) => {
    const basePeople = idsOutside(goneIds, branch.basePeople);
    return basePeople.length === 0 ? [] : [{ ...branch, basePeople }];
  });
  return { ...kept, ...listsWithout(family, kept), branches };
}

export function withoutParents(person: Person, parentIds: ReadonlySet<string>): Person {
  const { familyParent, father, mother, strongerParent } = person;
  const known = [father, mother].filter((id) => id != null);
  const left = idsOutside(parentIds, known);
  if (left.length === known.length) {
    return person;
  }
  const goneKeys = (['father', 'mother'] as const).filter((key) =>
    parentIds.has(person[key] ?? ''),
  );
  const proofKeys = left.length === 0 ? (['familyParent', 'parentageProof'] as const) : [];
  const strongerKeys = parentIds.has(strongerParent?.id ?? '') ? (['strongerParent'] as const) : [];
  const kept = withoutKeys(person, [goneKeys, proofKeys, strongerKeys].flat());
  const notes = kept.notes.filter((note) => !confidenceTexts.isAboutParents(note));
  if (strongerParent?.evidence === Evidence.DOCUMENT && left.includes(strongerParent.id)) {
    const documented = withoutKeys(kept, ['parentageEvidence', 'strongerParent']);
    return { ...documented, notes, parentageProof: Proof.DOCUMENT };
  }
  return left.every((id) => id === familyParent) ? { ...kept, notes } : kept;
}

export function withoutSiblings(person: Person, siblingIds: ReadonlySet<string>): Person {
  const { notes, siblings = [] } = person;
  const left = idsOutside(siblingIds, siblings);
  if (left.length === siblings.length) {
    return person;
  }
  return left.length === 0
    ? {
        ...withoutKeys(person, ['siblingProof', 'siblings']),
        notes: notes.filter((note) => !confidenceTexts.isAboutSiblings(note)),
      }
    : { ...person, siblings: left };
}

function addressesOf({ documents, people }: Family): ReadonlySet<string> {
  const links = people.map((person) => person.links);
  return new Set([documents, links.flat()].flat().map(({ address }) => address));
}

function citedWithout(cited: CitedPerson, goneIds: ReadonlySet<string>): CitedPerson {
  return cited.match != null && goneIds.has(cited.match.personId)
    ? withoutKeys(cited, ['match'])
    : cited;
}

function documentWithout(
  familyDocument: FamilyDocument,
  goneIds: ReadonlySet<string>,
): FamilyDocument {
  const { ownerIds, passages, people, record } = familyDocument;
  return {
    ...familyDocument,
    ownerIds: idsOutside(goneIds, ownerIds),
    passages: passages.map((passage) => passageWithout(passage, goneIds)),
    people: idsOutside(goneIds, people),
    ...(record != null && {
      record: { ...record, people: record.people.map((cited) => citedWithout(cited, goneIds)) },
    }),
  };
}

function godparentWithout(
  godparent: Godparent,
  goneIds: ReadonlySet<string>,
  names: ReadonlyMap<string, string>,
): Godparent {
  const { isProbable, note, personId, spouse } = godparent;
  return personId != null && goneIds.has(personId)
    ? {
        name: names.get(personId) ?? '',
        ...(isProbable != null && { isProbable }),
        ...(note != null && { note }),
        ...(spouse != null && { spouse }),
      }
    : godparent;
}

function hypothesisWithout(hypothesis: Hypothesis, goneIds: ReadonlySet<string>): Hypothesis {
  const { personIds } = hypothesis;
  return personIds == null
    ? hypothesis
    : { ...hypothesis, personIds: idsOutside(goneIds, personIds) };
}

function idsOutside(
  goneIds: ReadonlySet<string>,
  ids: ReadonlyArray<string>,
): ReadonlyArray<string> {
  return ids.filter((id) => !goneIds.has(id));
}

function isOnlyOf(goneIds: ReadonlySet<string>, ids: ReadonlyArray<string>): boolean {
  return ids.length > 0 && ids.every((id) => goneIds.has(id));
}

function lineWithout(line: DocumentLine, goneIds: ReadonlySet<string>): DocumentLine {
  return line.names == null
    ? line
    : { ...line, names: line.names.filter(({ personId }) => !goneIds.has(personId)) };
}

function listsWithout(before: Family, after: Family): Partial<Family> {
  const { discoveries, indexRecords, levelChanges, meetings, recordRemarks, updates } = before;
  const isGone = goneCheck(subjectIds(before), subjectIds(after));
  const isClosed = goneCheck(addressesOf(before), addressesOf(after));
  const isShown = ({ documentIds, personIds }: Discovery): boolean =>
    ![documentIds, personIds].flat().some((id) => isGone(id));
  return {
    indexRecords: indexRecords.filter(
      ({ address, ownerIds }) => !isClosed(address) && !ownerIds.some((id) => isGone(id)),
    ),
    meetings: meetings.filter(({ father, mother }) => !isGone(father) && !isGone(mother)),
    ...(discoveries != null && { discoveries: discoveries.filter((each) => isShown(each)) }),
    ...(levelChanges != null && {
      levelChanges: levelChanges.filter(
        ({ childId, parentId }) => !isGone(childId) && !isGone(parentId),
      ),
    }),
    ...(recordRemarks != null && {
      recordRemarks: recordRemarks.filter(({ subjectId }) => !isGone(subjectId)),
    }),
    ...(updates != null && {
      updates: updates.filter(({ subject }) => subject == null || !isGone(subject.id)),
    }),
  };
}

function goneCheck(
  before: ReadonlySet<string>,
  after: ReadonlySet<string>,
): (value: string) => boolean {
  return (value) => before.has(value) && !after.has(value);
}

function passageWithout(passage: DocumentPassage, goneIds: ReadonlySet<string>): DocumentPassage {
  return { ...passage, lines: passage.lines.map((line) => lineWithout(line, goneIds)) };
}

function personWithout(
  person: Person,
  goneIds: ReadonlySet<string>,
  names: ReadonlyMap<string, string>,
): Person {
  const { children, godchildren, godparents, relationships } = person;
  const named = (list: ReadonlyArray<Godparent>): ReadonlyArray<Godparent> =>
    list.map((godparent) => godparentWithout(godparent, goneIds, names));
  return {
    ...withoutSiblings(withoutParents(person, goneIds), goneIds),
    children: idsOutside(goneIds, children),
    relationships: relationships.filter(
      ({ partnerId }) => partnerId == null || !goneIds.has(partnerId),
    ),
    ...(godchildren != null && { godchildren: named(godchildren) }),
    ...(godparents != null && { godparents: named(godparents) }),
  };
}

function subjectIds({ documents, hypotheses, people }: Family): ReadonlySet<string> {
  return new Set([documents, hypotheses, people].flat().map(({ id }) => id));
}

function withoutKeys<T extends object>(item: T, keys: ReadonlyArray<keyof T>): T {
  const copy = { ...item };
  for (const key of keys) {
    Reflect.deleteProperty(copy, key);
  }
  return copy;
}

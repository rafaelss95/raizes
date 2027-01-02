import type { Family, Person } from '#source/client/family/family-types';
import { discoveryProblems } from '#source/checks/discovery-rules';
import { documentRecordProblems } from '#source/checks/document-record-rules';
import { inquiryProblems } from '#source/checks/inquiry-rules';
import { searchProblems } from '#source/checks/search-rules';
import { sourceProblems } from '#source/checks/source-rules';
import { loosePeople } from '#source/client/family/family-reach';
import { Evidence, Proof } from '#source/client/family/family-types';
import { evidenceLevel, isWeakLevel, LinkLevel } from '#source/client/family/link-level';
import { unknownTokens } from '#source/client/family/person-tokens';
import { plainHtml } from '#source/client/page/plain-html';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { notesTexts } from '#source/client/texts/notes-texts';

const MARK_PATTERN = /[^\p{L}]+$/u;
const levelsByStrength = [LinkLevel.PROBABLE, LinkLevel.VERY_PROBABLE, LinkLevel.DOCUMENT];
const weakKinds = new Set<string>(
  Object.values(Evidence).filter((kind) => isWeakLevel(evidenceLevel(kind))),
);

export function familyProblems(family: Family): ReadonlyArray<string> {
  const unknown = unknownTokens(family).map(
    () => 'The family data names a person or a document that does not exist',
  );
  const givenNames = new Set(family.people.map(({ name }) => firstWord(name)));
  const unexplained = family.people.flatMap((person, index) => {
    const place = `Person ${String(index + 1)} of the family data`;
    return [
      hasUnexplainedParents(person) ? `${place} has probable parents without a reason` : [],
      hasUnweighedParents(person)
        ? `${place} has probable parents without the kind of evidence`
        : [],
      hasUnexplainedSibling(person) ? `${place} has a probable sibling without a reason` : [],
      hasStrangeParent(person) ? `${place} has a family parent who is no parent` : [],
      hasStrangeStrongerParent(person)
        ? `${place} has a stronger parent who is no parent, or is not stronger`
        : [],
      hasUnexplainedPlace(person) ? `${place} has a probable place without a reason` : [],
      repeatsKinship(person, givenNames) ? `${place} has a note that repeats a kinship` : [],
    ].flat();
  });
  const places = new Map(family.people.map(({ id }, index) => [id, index + 1]));
  const loose = loosePeople(family).map(
    ({ id }) =>
      `Person ${String(places.get(id))} of the family data has no link to the start person`,
  );
  return [
    unknown,
    unexplained,
    loose,
    labeledTexts(family),
    discoveryProblems(family),
    documentRecordProblems(family),
    inquiryProblems(family),
    searchProblems(family, family.searches ?? []),
    sourceProblems(family),
  ].flat();
}

function hasStrangeParent({ familyParent, father, mother }: Person): boolean {
  return familyParent != null && ![father, mother].includes(familyParent);
}

function hasStrangeStrongerParent(person: Person): boolean {
  const { familyParent, father, mother, parentageEvidence, strongerParent } = person;
  if (strongerParent == null) {
    return false;
  }
  const { evidence, id } = strongerParent;
  const isOther = [father, mother].includes(id) && id !== familyParent;
  const isStronger =
    parentageEvidence != null && strengthOf(evidence) > strengthOf(parentageEvidence);
  return !isOther || !isStronger;
}

function hasProbableParents({ father, mother, parentageProof, proof }: Person): boolean {
  return (father ?? mother) != null && (parentageProof ?? proof) === Proof.PROBABLE;
}

function hasUnexplainedParents(person: Person): boolean {
  return (
    hasProbableParents(person) && !person.notes.some((note) => confidenceTexts.isAboutParents(note))
  );
}

function hasUnexplainedPlace({ places = [] }: Person): boolean {
  return places.some(({ isProbable, reason }) => isProbable === true && reason == null);
}

function hasUnexplainedSibling({ notes, siblingProof }: Person): boolean {
  return (
    siblingProof === Proof.PROBABLE && !notes.some((note) => confidenceTexts.isAboutSiblings(note))
  );
}

function hasUnweighedParents(person: Person): boolean {
  const { parentageEvidence } = person;
  const isWeighed = parentageEvidence != null && weakKinds.has(parentageEvidence);
  return hasProbableParents(person) && !isWeighed;
}

function strengthOf(evidence: Evidence): number {
  return levelsByStrength.indexOf(evidenceLevel(evidence));
}

function firstWord(text: string): string {
  const [word = ''] = text.split(' ');
  return word;
}

function labeledTexts({
  discoveries = [],
  documents,
  hypotheses,
  people,
}: Family): ReadonlyArray<string> {
  const texts = {
    discovery: discoveries.map(({ account = '', text, warning = '' }) => [account, text, warning]),
    document: documents.map(({ modernText }) => [modernText]),
    hypothesis: hypotheses.map(({ bodyHtml }) => [plainHtml(bodyHtml)]),
    person: people.map(({ notes, places = [], relationships, searchHint = '' }) =>
      [
        notes,
        places.map(({ reason = '' }) => reason),
        relationships.map(({ note = '' }) => note),
        searchHint,
      ].flat(),
    ),
  };
  return Object.entries(texts).flatMap(([subject, all]) =>
    all.flatMap((written, index) =>
      written.some((text) => notesTexts.hasLabel(text))
        ? [`The ${subject} ${String(index + 1)} of the family data has a text with a label`]
        : [],
    ),
  );
}

function repeatsKinship({ notes }: Person, givenNames: ReadonlySet<string>): boolean {
  return notes.some((note) => {
    const relative = notesTexts.kinIn(note);
    return relative != null && givenNames.has(firstWord(relative).replace(MARK_PATTERN, ''));
  });
}

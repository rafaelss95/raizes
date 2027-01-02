import type { Person, PersonDetail, Proof } from '#source/client/family/family-types';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { partnerIds } from '#source/client/family/relatives';

const marriageFacts = [LifeFact.MARRIAGE, LifeFact.LATER_MARRIAGE] as const;

export function toldMarriageOf(one: string, other: string): ToldMarriage | null {
  const ofOne = toldMarriages(one);
  const ofOther = toldMarriages(other);
  const textsOfOther = new Set(ofOther.map(({ text }) => text));
  const shared = ofOne.find(({ text }) => textsOfOther.has(text));
  const [own = null] = [
    partnerIds(one).length === 1 ? ofOne : [],
    partnerIds(other).length === 1 ? ofOther : [],
  ].flat();
  return shared ?? own;
}

export function detailsOutsideMarriages(
  { details = [] }: Person,
  hasList: boolean,
): ReadonlyArray<PersonDetail> {
  return hasList
    ? details.filter(({ fact }) => !marriageFacts.some((marriageFact) => marriageFact === fact))
    : details;
}

export function toldMarriages(id: string): ReadonlyArray<ToldMarriage> {
  const person = personOf(id);
  const { details = [], marriage, marriageProof = null } = person;
  const written =
    marriage == null
      ? []
      : [{ fact: LifeFact.MARRIAGE, person, proof: marriageProof, text: marriage }];
  const told = marriageFacts.flatMap((fact) =>
    details.flatMap((detail) =>
      detail.fact === fact ? [{ fact, person, proof: null, text: detail.text }] : [],
    ),
  );
  return [written, told].flat();
}

export type ToldMarriage = { fact: LifeFact; person: Person; proof: Proof | null; text: string };

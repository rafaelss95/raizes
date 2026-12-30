import type { LifeFact, Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { proofColor } from '#source/client/family/proof-color';
import { escapedHtml } from '#source/client/page/dom';
import { panelCopy } from '#source/client/texts/panel-texts';

const FACT_WITH_NOTE_PATTERN = /^([^()]*?) ?\((.*)\)$/u;
const PLACE_START_PATTERN = /^[^\d(,]*(?:[(,]|$)/u;

export function birthLabel({ birth = '', shortBirth }: Person): string {
  const isPlace = shortBirth.length === 0 && PLACE_START_PATTERN.test(birth);
  return birth.length > 0 && isPlace ? panelCopy.birthplace : panelCopy.birth;
}

export function factHtml({ placesHtml = '', source, text }: FactContent): string {
  if (text.length === 0) {
    return placesHtml;
  }
  const [, fact, note] = FACT_WITH_NOTE_PATTERN.exec(text) ?? [];
  if (fact == null || note == null || panelCopy.hasLaterNote(note)) {
    const origin = source == null ? '' : originHtml(source, proofText(source));
    return `${escapedHtml(text)}${placesHtml}${origin}`;
  }
  const sentence = `${note.charAt(0).toUpperCase()}${note.slice(1)}`;
  const origin =
    source == null
      ? `<div class="origin">${escapedHtml(sentence)}</div>`
      : originHtml(source, sentence);
  return `${escapedHtml(fact)}${placesHtml}${origin}`;
}

export function factSource(person: Person, field: LifeFact.BIRTH | LifeFact.DEATH): Proof | null {
  const isFromFamily =
    person.proof === Proof.FAMILY || panelCopy.isToldByFamily(person[field] ?? '');
  return person[`${field}Proof`] ?? (isFromFamily ? Proof.FAMILY : null);
}

export function parentageHtml({ father, mother, parentageProof, proof }: Person): string {
  return father == null && mother == null
    ? ''
    : originHtml(parentageProof ?? proof, panelCopy.parentage(proofText(parentageProof ?? proof)));
}

export function proofText(proof: Proof): string {
  switch (proof) {
    case Proof.BOOK:
      return panelCopy.proofBook;
    case Proof.CERTIFICATE:
      return panelCopy.proofCertificate;
    case Proof.DOCUMENT:
    case Proof.FAMILY:
      return panelCopy.proofFamily;
    case Proof.INDEXED:
      return panelCopy.proofIndexed;
    case Proof.ORIGINAL:
      return panelCopy.proofOriginal;
    case Proof.PROBABLE:
      return panelCopy.proofProbable;
  }
}

function originHtml(proof: Proof, text: string): string {
  return `<div class="origin"><span class="fact-dot" style="background:${proofColor(proof)}"></span><span>${escapedHtml(text)}</span></div>`;
}

type FactContent = { placesHtml?: string; source: Proof | null; text: string };

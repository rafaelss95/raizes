import type { Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { cssVariable, escapedHtml } from '#source/client/page/dom';
import { panelCopy } from '#source/client/texts/panel-texts';

const FACT_WITH_NOTE_PATTERN = /^([^()]+) \((.*)\)$/u;
const PLACE_START_PATTERN = /^[^\d(,]*(?:[(,]|$)/u;

export enum FactField {
  BIRTH = 'birth',
  DEATH = 'death',
}

export function birthLabel({ birth = '', shortBirth }: Person): string {
  const isPlace = shortBirth.length === 0 && PLACE_START_PATTERN.test(birth);
  return birth.length > 0 && isPlace ? panelCopy.birthplace : panelCopy.birth;
}

export function factHtml(person: Person, field: FactField): string {
  const text = person[field] ?? '';
  const source = factSource(person, field);
  const [, fact, note] = FACT_WITH_NOTE_PATTERN.exec(text) ?? [];
  if (fact == null || note == null || panelCopy.hasLaterNote(note)) {
    return `${escapedHtml(text)}${source == null ? '' : originHtml(source, proofText(source))}`;
  }
  const sentence = `${note.charAt(0).toUpperCase()}${note.slice(1)}`;
  const origin =
    source == null
      ? `<div class="origin">${escapedHtml(sentence)}</div>`
      : originHtml(source, sentence);
  return `${escapedHtml(fact)}${origin}`;
}

export function parentageHtml({ father, mother, proof }: Person): string {
  return father == null && mother == null
    ? ''
    : originHtml(proof, panelCopy.parentage(proofText(proof)));
}

export function proofColor(proof: Proof): string {
  switch (proof) {
    case Proof.CERTIFICATE:
    case Proof.DOCUMENT:
      return cssVariable('--success');
    case Proof.FAMILY:
      return cssVariable('--text-faint');
    case Proof.INDEXED:
      return cssVariable('--warning');
    case Proof.ORIGINAL:
      return cssVariable('--success');
  }
}

export function proofText(proof: Proof): string {
  switch (proof) {
    case Proof.CERTIFICATE:
      return panelCopy.proofCertificate;
    case Proof.DOCUMENT:
    case Proof.FAMILY:
      return panelCopy.proofFamily;
    case Proof.INDEXED:
      return panelCopy.proofIndexed;
    case Proof.ORIGINAL:
      return panelCopy.proofOriginal;
  }
}

function factSource(person: Person, field: FactField): Proof | null {
  const isFromFamily =
    person.proof === Proof.FAMILY || panelCopy.isToldByFamily(person[field] ?? '');
  return person[`${field}Proof`] ?? (isFromFamily ? Proof.FAMILY : null);
}

function originHtml(proof: Proof, text: string): string {
  return `<div class="origin"><span class="fact-dot" style="background:${proofColor(proof)}"></span><span>${escapedHtml(text)}</span></div>`;
}

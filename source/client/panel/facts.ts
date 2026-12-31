import type { LifeFact, Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { proofColor } from '#source/client/family/proof-color';
import { escapedHtml } from '#source/client/page/dom';
import { textWithTellersHtml } from '#source/client/panel/people-in-text';
import { factSourceHtml } from '#source/client/panel/source-links';
import { panelCopy } from '#source/client/texts/panel-texts';

const FACT_WITH_NOTE_PATTERN = /^([^()]*?) ?\((.*)\)$/u;
const PLACE_START_PATTERN = /^[^\d(,]*(?:[(,]|$)/u;

export function birthLabel({ birth = '', shortBirth }: Person): string {
  const isPlace = shortBirth.length === 0 && PLACE_START_PATTERN.test(birth);
  return birth.length > 0 && isPlace ? panelCopy.birthplace : panelCopy.birth;
}

export function factHtml({ placesHtml = '', source, sources = [], text }: FactContent): string {
  if (text.length === 0) {
    return `${placesHtml}${originsHtml(source, null, sources)}`;
  }
  const [, fact, note] = FACT_WITH_NOTE_PATTERN.exec(text) ?? [];
  if (fact == null || note == null || panelCopy.hasLaterNote(note)) {
    const origins = originsHtml(source, source == null ? null : proofText(source), sources);
    return `${escapedHtml(text)}${placesHtml}${origins}`;
  }
  const sentence = `${note.charAt(0).toUpperCase()}${note.slice(1)}`;
  return `${escapedHtml(fact)}${placesHtml}${originsHtml(source, sentence, sources)}`;
}

export function factSource(person: Person, field: LifeFact.BIRTH | LifeFact.DEATH): Proof | null {
  const isFromFamily =
    person.proof === Proof.FAMILY || panelCopy.isToldByFamily(person[field] ?? '');
  return person[`${field}Proof`] ?? (isFromFamily ? Proof.FAMILY : null);
}

export function proofText(proof: Proof): string {
  switch (proof) {
    case Proof.BOOK:
      return panelCopy.proofBook;
    case Proof.CERTIFICATE:
      return panelCopy.proofCertificate;
    case Proof.DOCUMENT:
      return panelCopy.proofDocument;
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

function originHtml(proof: Proof | null, html: string): string {
  const dot =
    proof == null ? '' : `<span class="fact-dot" style="background:${proofColor(proof)}"></span>`;
  return `<div class="origin">${dot}<span>${html}</span></div>`;
}

function originsHtml(
  proof: Proof | null,
  text: string | null,
  sources: ReadonlyArray<string>,
): string {
  if (text == null) {
    return sources.map((source) => originHtml(null, factSourceHtml(source))).join('');
  }
  const [only] = sources;
  const told = textWithTellersHtml(text);
  if (only != null && sources.length === 1 && told === escapedHtml(text)) {
    return originHtml(proof, factSourceHtml(only, text));
  }
  return [
    originHtml(proof, told),
    ...sources.map((source) => originHtml(null, factSourceHtml(source))),
  ].join('');
}

type FactContent = {
  placesHtml?: string;
  source: Proof | null;
  sources?: ReadonlyArray<string>;
  text: string;
};

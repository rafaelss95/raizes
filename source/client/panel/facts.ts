import type { LifeFact, Person } from '#source/client/family/family-types';
import type { FactPlace } from '#source/client/panel/place-lines';
import { Proof } from '#source/client/family/family-types';
import { proofColor } from '#source/client/family/proof-color';
import { escapedHtml } from '#source/client/page/dom';
import { textWithTellersHtml } from '#source/client/panel/people-in-text';
import { factSourceHtml } from '#source/client/panel/source-links';
import { factOriginTexts } from '#source/client/texts/fact-origin-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const FACT_WITH_NOTE_PATTERN = /^([^()]*?) ?\((.*)\)$/u;
const NOTE_END_PATTERN = /\)(?<tags>(?:<\/\w+>)*)$/u;
const nowhere: FactPlace = { html: '', text: '' };
const PLACE_START_PATTERN = /^[^\d(,]*(?:[(,]|$)/u;

export function birthLabel({ birth = '', shortBirth }: Person): string {
  const isPlace = shortBirth.length === 0 && PLACE_START_PATTERN.test(birth);
  return birth.length > 0 && isPlace ? panelCopy.birthplace : panelCopy.birth;
}

export function factOf(
  label: string,
  { after = '', place = nowhere, source, sources = [], text }: FactContent,
): Fact {
  const written = `${text}${after}`;
  if (written.length === 0) {
    return {
      label,
      note: '',
      originsHtml: originsHtml(source, null, sources),
      text: place.text,
      valueHtml: place.html,
    };
  }
  const [, fact, note] = FACT_WITH_NOTE_PATTERN.exec(written) ?? [];
  if (fact == null || note == null || panelCopy.hasLaterNote(note)) {
    const proof = source == null ? null : proofText(source);
    return {
      label,
      note: '',
      originsHtml: originsHtml(source, proof, sources),
      ...withPlace(written, text.length, place),
    };
  }
  const sentence = `${note.charAt(0).toUpperCase()}${note.slice(1)}`;
  return {
    label,
    note: sentence,
    originsHtml: originsHtml(source, sentence, sources),
    ...withPlace(fact, text.length, place),
  };
}

export function factSource(person: Person, field: ProvenFact): Proof | null {
  const isFromFamily =
    person.proof === Proof.FAMILY || panelCopy.isToldByFamily(person[field] ?? '');
  return person[`${field}Proof`] ?? (isFromFamily ? Proof.FAMILY : null);
}

export function factWithOrigin(fact: Fact, proof: Proof | null): Fact {
  const words = proof == null ? undefined : factOriginTexts.get(proof);
  if (words == null || fact.text.length === 0 || fact.text.includes(words)) {
    return fact;
  }
  const isNoted = fact.text.endsWith(')') && NOTE_END_PATTERN.test(fact.valueHtml);
  return isNoted
    ? {
        ...fact,
        text: fact.text.replace(NOTE_END_PATTERN, `; ${words})`),
        valueHtml: fact.valueHtml.replace(NOTE_END_PATTERN, `; ${words})$<tags>`),
      }
    : {
        ...fact,
        text: `${fact.text} (${words})`,
        valueHtml: `${fact.valueHtml} <span class="fact-origin">(${words})</span>`,
      };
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

function withPlace(written: string, placeStart: number, { html, text }: FactPlace): PlacedFact {
  const before = written.slice(0, placeStart);
  const after = written.slice(placeStart);
  const comma = before.length === 0 || before.endsWith(' ') || html.length === 0 ? '' : ', ';
  return {
    text: `${before}${comma}${text}${after}`,
    valueHtml: `${escapedHtml(before)}${comma}${html}${escapedHtml(after)}`,
  };
}

export type Fact = {
  label: string;
  note: string;
  originsHtml: string;
  text: string;
  valueHtml: string;
};

type FactContent = {
  after?: string;
  place?: FactPlace;
  source: Proof | null;
  sources?: ReadonlyArray<string>;
  text: string;
};

type PlacedFact = { text: string; valueHtml: string };

type ProvenFact = LifeFact.BAPTISM | LifeFact.BIRTH | LifeFact.DEATH | LifeFact.MARRIAGE;

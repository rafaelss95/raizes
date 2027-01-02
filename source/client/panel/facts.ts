import type { LifeFact, Person } from '#source/client/family/family-types';
import type { FactPlace, ShownPlace } from '#source/client/panel/place-lines';
import type { SourceLink } from '#source/client/panel/source-links';
import { Proof } from '#source/client/family/family-types';
import { textWithTellers } from '#source/client/panel/people-in-text';
import { factSourceLink, SourceKind } from '#source/client/panel/source-links';
import { factOriginTexts } from '#source/client/texts/fact-origin-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const FACT_WITH_NOTE_PATTERN = /^([^()]*?) ?\((.*)\)$/u;
const NOTE_END = ')';
const emptyValue: FactValue = { after: '', before: '', origin: null, places: [], reason: null };
const nowhere: FactPlace = { places: [], reason: null, text: '' };
const PLACE_START_PATTERN = /^[^\d(,]*(?:[(,]|$)/u;

export enum OriginLayout {
  MARKED = 'marked',
  PLAIN = 'plain',
}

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
      origins: originsOf(source, null, sources),
      text: place.text,
      value: valueOfPlace(place),
    };
  }
  const [, fact, note] = FACT_WITH_NOTE_PATTERN.exec(written) ?? [];
  if (fact == null || note == null || panelCopy.hasLaterNote(note)) {
    const proof = source == null ? null : proofText(source);
    return {
      label,
      note: '',
      origins: originsOf(source, proof, sources),
      ...withPlace(written, text.length, place),
    };
  }
  const sentence = `${note.charAt(0).toUpperCase()}${note.slice(1)}`;
  return {
    label,
    note: sentence,
    origins: originsOf(source, sentence, sources),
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
  const noted = valueWithNote(fact.value, `; ${words})`);
  return noted == null
    ? { ...fact, text: `${fact.text} (${words})`, value: { ...fact.value, origin: `(${words})` } }
    : { ...fact, text: withLongerNote(fact.text, `; ${words})`), value: noted };
}

export function isEmptyValue({ after, before, places }: FactValue): boolean {
  return before.length + places.length + after.length === 0;
}

export function plainValue(text: string): FactValue {
  return { ...emptyValue, before: text };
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

export function valueOfPlace({ places, reason }: FactPlace): FactValue {
  return { ...emptyValue, places, reason };
}

function markedOrigin(proof: Proof | null, source: SourceLink | null): FactOrigin {
  return { layout: OriginLayout.MARKED, proof, source };
}

function originsOf(
  proof: Proof | null,
  text: string | null,
  sources: ReadonlyArray<string>,
): ReadonlyArray<FactOrigin> {
  const links = sources.map((source) => markedOrigin(null, factSourceLink(source)));
  if (text == null) {
    return links;
  }
  const [only] = sources;
  const isPlain = textWithTellers(text).every(({ personId }) => personId == null);
  return only != null && sources.length === 1 && isPlain
    ? [markedOrigin(proof, factSourceLink(only, text))]
    : [markedOrigin(proof, { kind: SourceKind.TEXT, text }), links].flat();
}

function valueWithNote(value: FactValue, ending: string): FactValue | null {
  const { after, before, places, reason } = value;
  const lastPlace = places.at(-1);
  if (after.length > 0) {
    return after.endsWith(NOTE_END) ? { ...value, after: withLongerNote(after, ending) } : null;
  }
  if (lastPlace == null) {
    return before.endsWith(NOTE_END) ? { ...value, before: withLongerNote(before, ending) } : null;
  }
  const { note } = lastPlace;
  return reason == null && note.endsWith(NOTE_END)
    ? {
        ...value,
        places: [...places.slice(0, -1), { ...lastPlace, note: withLongerNote(note, ending) }],
      }
    : null;
}

function withLongerNote(text: string, ending: string): string {
  return `${text.slice(0, -NOTE_END.length)}${ending}`;
}

function withPlace(written: string, placeStart: number, place: FactPlace): PlacedFact {
  const { places, reason, text } = place;
  const start = written.slice(0, placeStart);
  const after = written.slice(placeStart);
  const comma = start.length === 0 || start.endsWith(' ') || places.length === 0 ? '' : ', ';
  const before = `${start}${comma}`;
  return {
    text: `${before}${text}${after}`,
    value: { after, before, origin: null, places, reason },
  };
}

export type Fact = {
  label: string;
  note: string;
  origins: ReadonlyArray<FactOrigin>;
  text: string;
  value: FactValue;
};

type FactContent = {
  after?: string;
  place?: FactPlace;
  source: Proof | null;
  sources?: ReadonlyArray<string>;
  text: string;
};

export type FactOrigin = { layout: OriginLayout; proof: Proof | null; source: SourceLink | null };

export type FactValue = {
  after: string;
  before: string;
  origin: string | null;
  places: ReadonlyArray<ShownPlace>;
  reason: string | null;
};

type PlacedFact = { text: string; value: FactValue };

type ProvenFact = LifeFact.BAPTISM | LifeFact.BIRTH | LifeFact.DEATH | LifeFact.MARRIAGE;

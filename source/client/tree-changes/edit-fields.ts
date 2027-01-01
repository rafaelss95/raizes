import type { FactField } from '#source/client/tree-changes/change-types';
import type { WrittenFact } from '#source/client/tree-changes/written-facts';
import { Proof, Sex } from '#source/client/family/family-types';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { proofNames, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { factNames } from '#source/client/texts/tree-news-texts';
import { proofOrNull, sexOrNull } from '#source/client/tree-changes/read-change';
import { exampleDates } from '#source/client/tree-changes/written-date';

const NAME_LENGTH = 160;
const NOTES_LENGTH = 12_000;
const NOTE_BREAK_PATTERN = /\n\s*\n/u;
const NOTE_SEPARATOR = '\n\n';
const PLACES_LIST_ID = 'edit-places';
const SHORT_TEXT_LENGTH = 250;
const offeredProofs = [
  Proof.FAMILY,
  Proof.CERTIFICATE,
  Proof.ORIGINAL,
  Proof.DOCUMENT,
  Proof.PROBABLE,
  Proof.BOOK,
];

export function checkboxHtml(
  name: string,
  label: string,
  attributes = '',
  isChecked = false,
): string {
  return `<label class="edit-check field-label" ${attributes}><input class="edit-check-input" data-element="${name}" type="checkbox"${isChecked ? ' checked' : ''} /><span>${label}</span></label>`;
}

export function detailsHtml({ fieldsHtml, heading, isOpen, shown }: Details): string {
  return `<details class="edit-fact"${isOpen ? ' open' : ''}><summary class="edit-fact-summary"><b>${heading}</b><small class="edit-fact-value">${escapedHtml(shown || treeChangesTexts.emptyValue)}</small><svg aria-hidden="true" class="edit-chevron" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-width="2" viewBox="0 0 24 24" width="16"><path d="M6 9l6 6 6-6"/></svg></summary>${fieldsHtml}</details>`;
}

export function factFieldsHtml(field: FactField, fact: WrittenFact, isOpen: boolean): string {
  const name = `edit-${field}`;
  const shown = [fact.date, fact.place].filter((part) => part.length > 0).join(', ');
  const fields = [
    inputHtml({
      example: treeChangesTexts.dateExample(exampleDates),
      label: treeChangesTexts.date,
      name: `${name}-date`,
      value: fact.date,
    }),
    inputHtml({
      attributes: `list="${PLACES_LIST_ID}"`,
      example: treeChangesTexts.placeExample,
      label: treeChangesTexts.place,
      name: `${name}-place`,
      value: fact.place,
    }),
    inputHtml({
      example: treeChangesTexts.detailsExample,
      label: treeChangesTexts.details,
      name: `${name}-details`,
      value: fact.details,
    }),
    inputHtml({
      example: treeChangesTexts.sourceExample,
      label: treeChangesTexts.source,
      name: `${name}-source`,
      value: fact.source,
    }),
    proofFieldHtml(`${name}-proof`, treeChangesTexts.certainty, fact.proof),
  ];
  return detailsHtml({ fieldsHtml: fields.join(''), heading: factNames[field], isOpen, shown });
}

export function nameHtml(value: string): string {
  return `<label class="field-label">${treeChangesTexts.name}<input autocomplete="off" class="ui-input" data-element="edit-name" maxlength="${String(NAME_LENGTH)}" type="text" value="${escapedHtml(value)}"/></label>`;
}

export function notesHtml(notes: ReadonlyArray<string>, label: string): string {
  return `<label class="field-label">${label}<textarea aria-describedby="edit-notes-hint" class="ui-textarea edit-notes" data-element="edit-notes" maxlength="${String(NOTES_LENGTH)}">${escapedHtml(notes.join(NOTE_SEPARATOR))}</textarea></label><p class="hint" id="edit-notes-hint">${treeChangesTexts.notesHint}</p>`;
}

export function placesListHtml(places: ReadonlyArray<string>): string {
  const options = places.map((place) => `<option value="${escapedHtml(place)}"></option>`);
  return `<datalist id="${PLACES_LIST_ID}">${options.join('')}</datalist>`;
}

export function proofFieldHtml(
  name: string,
  label: string,
  chosen: Proof | null,
  { attributes = '', names = proofNames }: ProofFieldOptions = {},
): string {
  const usual = offeredProofs.filter((proof) => proof in names);
  const offered = [...new Set([...usual, chosen ?? Proof.FAMILY])];
  const options = offered.map((proof): Option => [proof, names[proof] ?? proofNames[proof]]);
  return selectHtml({
    attributes,
    chosen: chosen ?? '',
    label,
    name,
    options: chosen == null ? [['', treeChangesTexts.untold], ...options] : options,
  });
}

export function readChecked(name: string): boolean {
  return elementOf(name, HTMLInputElement).checked;
}

export function readNotes(): ReadonlyArray<string> {
  return elementOf('edit-notes', HTMLTextAreaElement)
    .value.split(NOTE_BREAK_PATTERN)
    .flatMap((note) => note.trim() || []);
}

export function readProof(name: string): Proof | null {
  return proofOrNull(elementOf(name, HTMLSelectElement).value);
}

export function readSex(): Sex | null {
  return sexOrNull(elementOf('edit-sex', HTMLSelectElement).value);
}

export function readText(name: string): string {
  return elementOf(name, HTMLInputElement).value.trim();
}

export function readWrittenFact(field: FactField): WrittenFact {
  const name = `edit-${field}`;
  return {
    date: readText(`${name}-date`),
    details: readText(`${name}-details`),
    place: readText(`${name}-place`),
    proof: readProof(`${name}-proof`),
    source: readText(`${name}-source`),
  };
}

export function selectHtml({ attributes = '', chosen, label, name, options }: Select): string {
  const rows = options.map(
    ([value, text]) =>
      `<option value="${escapedHtml(value)}"${value === chosen ? ' selected' : ''}>${escapedHtml(text)}</option>`,
  );
  return `<div class="suggestion-field" ${attributes}><span id="${name}-label">${label}</span><select class="ui-select" aria-labelledby="${name}-label" data-element="${name}">${rows.join('')}</select></div>`;
}

export function sexFieldHtml(chosen: Sex | null, attributes = ''): string {
  return selectHtml({
    attributes,
    chosen: chosen ?? '',
    label: treeChangesTexts.sex,
    name: 'edit-sex',
    options: [
      ['', treeChangesTexts.untold],
      [Sex.FEMALE, treeChangesTexts.sexes[Sex.FEMALE]],
      [Sex.MALE, treeChangesTexts.sexes[Sex.MALE]],
    ],
  });
}

export function inputHtml({ attributes = '', example = '', label, name, value }: Input): string {
  return `<label class="field-label">${label}<input autocomplete="off" class="ui-input" data-element="${name}" maxlength="${String(SHORT_TEXT_LENGTH)}" placeholder="${escapedHtml(example)}" type="text" value="${escapedHtml(value)}" ${attributes}/></label>`;
}

type Details = { fieldsHtml: string; heading: string; isOpen: boolean; shown: string };

type Input = { attributes?: string; example?: string; label: string; name: string; value: string };

export type Option = readonly [string, string];

type ProofFieldOptions = { attributes?: string; names?: Readonly<Partial<Record<Proof, string>>> };

type Select = {
  attributes?: string;
  chosen: string;
  label: string;
  name: string;
  options: ReadonlyArray<Option>;
};

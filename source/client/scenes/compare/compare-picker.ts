import type { FamilyDocument } from '#source/client/family/family-types';
import type { PickerGroup } from '#source/client/scenes/compare/compare-markup';
import { closestElement, isHidden } from '#source/client/controls/elements';
import { documentsAgainst } from '#source/client/family/disagreements';
import { isLockedDocument } from '#source/client/family/document-access';
import { findPerson } from '#source/client/family/family-store';
import { normalizedText } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import { pickerHtml } from '#source/client/scenes/compare/compare-markup';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { compareTexts } from '#source/client/texts/compare-texts';

const SPACE_PATTERN = /\s+/u;
const state: PickerState = { answer: null };

export function openPicker({ onChoose, onClose, otherId }: Picker): void {
  const picker = pickerElement();
  const groups = pickerGroups(otherId);
  const documents = groups.flatMap((group) => group.documents);
  forgetAnswer(picker);
  picker.innerHTML = pickerHtml(groups);
  picker.hidden = false;
  const search = elementOf('compare-search', HTMLInputElement);
  search.addEventListener('input', () => {
    showMatches(documents, search.value);
  });
  state.answer = (event): void => {
    const id = closestElement(event, '[data-document]')?.dataset.document;
    if (closestElement(event, '[data-picker-back]') != null) {
      closePicker();
      onClose();
    } else if (id != null) {
      const refusal = refusalOf(documents, id, otherId);
      if (refusal == null) {
        closePicker();
        onChoose(id);
      } else {
        elementOf('compare-note', HTMLElement).textContent = refusal;
      }
    }
  };
  picker.addEventListener('click', state.answer);
}

export function closePicker(): boolean {
  const picker = pickerElement();
  const wasOpen = !isHidden(picker);
  forgetAnswer(picker);
  picker.hidden = true;
  picker.innerHTML = '';
  return wasOpen;
}

export function pickerGroups(otherId: string | null): ReadonlyArray<PickerGroup> {
  const documents = shownDocuments().filter(({ id }) => id !== otherId);
  const other = shownDocuments().find(({ id }) => id === otherId);
  const against = otherId == null ? new Set<string>() : documentsAgainst(otherId);
  const people = new Set(other == null ? [] : citedIds(other));
  const isRelated = (each: FamilyDocument): boolean =>
    citedIds(each).some((id): boolean => people.has(id));
  const groupOf = (each: FamilyDocument): string => {
    if (against.has(each.id)) {
      return compareTexts.disagreeing;
    }
    return isRelated(each) ? compareTexts.samePeople : compareTexts.otherDocuments;
  };
  return [compareTexts.disagreeing, compareTexts.samePeople, compareTexts.otherDocuments].flatMap(
    (title) => {
      const own = documents.filter((each) => groupOf(each) === title);
      return own.length === 0 ? [] : [{ documents: own, title }];
    },
  );
}

function citedIds({ ownerIds, people }: FamilyDocument): ReadonlyArray<string> {
  return [ownerIds, people].flat();
}

function forgetAnswer(picker: HTMLElement): void {
  if (state.answer != null) {
    picker.removeEventListener('click', state.answer);
    state.answer = null;
  }
}

function isMatch(familyDocument: FamilyDocument, query: string): boolean {
  const { kind, title, year } = familyDocument;
  const names = citedIds(familyDocument).map((id) => findPerson(id)?.name ?? '');
  const text = normalizedText([title, kind, year, names].flat().join(' '));
  return query.split(SPACE_PATTERN).every((word) => text.includes(word));
}

function pickerElement(): HTMLElement {
  return elementOf('compare-picker', HTMLElement);
}

function refusalOf(
  documents: ReadonlyArray<FamilyDocument>,
  id: string,
  otherId: string | null,
): string | null {
  if (id === otherId) {
    return compareTexts.sameSheet;
  }
  const isLocked = documents.some((each) => each.id === id && isLockedDocument(each));
  return isLocked ? compareTexts.reserved : null;
}

function showMatches(documents: ReadonlyArray<FamilyDocument>, searchText: string): void {
  const query = normalizedText(searchText.trim());
  const found = new Set(documents.flatMap((each) => (isMatch(each, query) ? [each.id] : [])));
  for (const group of pickerElement().querySelectorAll<HTMLElement>('[data-picker-group]')) {
    const cards = [...group.querySelectorAll<HTMLElement>('[data-document]')];
    for (const card of cards) {
      card.hidden = !found.has(card.dataset.document ?? '');
    }
    group.hidden = cards.every((card) => isHidden(card));
  }
  elementOf('compare-nothing', HTMLElement).hidden = found.size > 0;
}

type Picker = { onChoose: (id: string) => void; onClose: () => void; otherId: string | null };

type PickerState = { answer: ((event: Event) => void) | null };

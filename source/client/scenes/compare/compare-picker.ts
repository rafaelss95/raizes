import type { FamilyDocument } from '#source/client/family/family-types';
import { closestElement, isHidden } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import {
  matchingIds,
  pickerGroups,
  refusalOf,
} from '#source/client/scenes/compare/compare-candidates';
import { pickerHtml } from '#source/client/scenes/compare/compare-markup';

const state: PickerState = { answer: null };

export function openPicker({ onChoose, onClose, otherId }: Picker): void {
  const picker = pickerElement();
  const groups = pickerGroups(otherId);
  const documents = groups.flatMap((group) => group.documents);
  forgetAnswer(picker);
  picker.innerHTML = pickerHtml(groups);
  picker.hidden = false;
  const search = elementOf('compare-search', HTMLInputElement);
  search.addEventListener('input', () => showMatches(documents, search.value));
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

function forgetAnswer(picker: HTMLElement): void {
  if (state.answer != null) {
    picker.removeEventListener('click', state.answer);
    state.answer = null;
  }
}

function pickerElement(): HTMLElement {
  return elementOf('compare-picker', HTMLElement);
}

function showMatches(documents: ReadonlyArray<FamilyDocument>, searchText: string): void {
  const found = matchingIds(documents, searchText);
  for (const group of pickerElement().querySelectorAll<HTMLElement>('[data-picker-group]')) {
    const cards = [...group.querySelectorAll<HTMLElement>('[data-document]')];
    for (const card of cards) {
      card.hidden = !found.has(card.dataset.document ?? '');
    }
    group.hidden = cards.every((card) => isHidden(card));
  }
  elementOf('compare-nothing', HTMLElement).hidden = found.size > 0;
}

type Picker = {
  onChoose: (id: string) => void;
  onClose: () => void;
  otherId: string | null;
};

type PickerState = { answer: ((event: Event) => void) | null };

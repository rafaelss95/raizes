import '#source/client/scenes/compare/compare.css';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Disagreement, Reading } from '#source/client/family/disagreements';
import type { FamilyDocument } from '#source/client/family/family-types';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { closestElement } from '#source/client/controls/elements';
import { disagreementsBetween } from '#source/client/family/disagreements';
import { isLockedDocument } from '#source/client/family/document-access';
import { elementOf } from '#source/client/page/dom';
import { shownModal } from '#source/client/page/modal-window';
import {
  COMPARE_TITLE_ID,
  compareHtml,
  CompareView,
  topicsHtml,
} from '#source/client/scenes/compare/compare-markup';
import { closePicker, openPicker } from '#source/client/scenes/compare/compare-picker';
import { CompareSide } from '#source/client/scenes/compare/compare-side';
import { startPictureDecoder } from '#source/client/scenes/documents/sheet-pictures';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';

const sideNumbers = [0, 1] as const;
const state: CompareState = { ids: [null, null], modal: null, sides: [], topic: null };

export function startCompare(): void {
  startPictureDecoder();
  registerPageActions({ openCompare });
  registerWindow(WindowName.COMPARE, {
    close: () => {
      state.modal?.close();
    },
    open: openCompare,
  });
}

function choose(side: SideNumber): void {
  openPicker({
    onChoose: (id) => {
      const other = state.ids[side === 0 ? 1 : 0];
      showPair(side === 0 ? [id, other] : [other, id]);
      state.sides[side]?.focus();
    },
    onClose: () => {
      state.sides[side]?.focus();
    },
    otherId: state.ids[side === 0 ? 1 : 0],
  });
}

function draw(): void {
  const [oneId, otherId] = state.ids;
  const topics = oneId == null || otherId == null ? [] : disagreementsBetween(oneId, otherId);
  const [firstTopic = null] = topics;
  const topic = topics.find((each) => each === state.topic) ?? firstTopic;
  state.topic = topic;
  const element = elementOf('compare-topics', HTMLElement);
  element.hidden = topics.length === 0;
  element.innerHTML = topicsHtml(topics, topic);
  for (const number of sideNumbers) {
    const id = state.ids[number];
    state.sides[number]?.show(documentOf(id), readingIn(topic, id));
  }
}

function documentOf(id: string | null): FamilyDocument | null {
  return id == null ? null : (openDocuments().find((each) => each.id === id) ?? null);
}

function openDocuments(): ReadonlyArray<FamilyDocument> {
  return shownDocuments().filter((document) => !isLockedDocument(document));
}

function openCompare(value = ''): void {
  const known = new Set(openDocuments().map(({ id }) => id));
  const [one = null, other = null] = value.split(VALUE_SEPARATOR).filter((id) => known.has(id));
  if (state.modal == null) {
    showWindow();
  }
  closePicker();
  showPair([one, other]);
}

function readingIn(topic: Disagreement | null, id: string | null): Reading | null {
  return topic?.readings.find(({ documentId }) => documentId === id) ?? null;
}

function showPair(ids: DocumentPair): void {
  state.ids = ids;
  openedWindow(WindowName.COMPARE, ids.filter((id) => id != null).join(VALUE_SEPARATOR));
  draw();
}

function showView(view: string): void {
  if (state.modal == null) {
    return;
  }
  state.modal.dataset.view = view;
  for (const button of state.modal.querySelectorAll<HTMLElement>('[data-show-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.showView === view));
  }
}

function showWindow(): void {
  const modal = shownModal({
    classNames: ['compare'],
    html: compareHtml(),
    onClose: () => {
      for (const side of state.sides) {
        side.close();
      }
      Object.assign(state, { ids: [null, null], modal: null, sides: [], topic: null });
      closedWindow(WindowName.COMPARE);
    },
    titleId: COMPARE_TITLE_ID,
  });
  state.modal = modal;
  state.sides = sideNumbers.map(
    (number) =>
      new CompareSide(number, () => {
        choose(number);
      }),
  );
  modal.addEventListener('cancel', (event) => {
    if (closePicker()) {
      event.preventDefault();
    }
  });
  modal.addEventListener('click', (event) => {
    const { showView: view, topic } = closestElement(event, 'button')?.dataset ?? {};
    if (view != null) {
      showView(view);
    }
    if (topic != null) {
      const [oneId, otherId] = state.ids;
      state.topic = disagreementsBetween(oneId ?? '', otherId ?? '')[numberFrom(topic)] ?? null;
      draw();
    }
  });
  showView(CompareView.PICTURE);
}

type CompareState = {
  ids: DocumentPair;
  modal: HTMLDialogElement | null;
  sides: ReadonlyArray<CompareSide>;
  topic: Disagreement | null;
};

type DocumentPair = readonly [string | null, string | null];

type SideNumber = (typeof sideNumbers)[number];

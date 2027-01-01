import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { closestElement } from '#source/client/scenes/camera/dialog-motion';
import { saveDocumentLevel } from '#source/client/scenes/documents/documents-client';
import { lockIconHtml } from '#source/client/scenes/documents/lock-look';
import { documentLevelTexts } from '#source/client/texts/documents-texts';
import { changeDocuments } from '#source/client/tree-changes/changes-store';

const FAMILY_LEVEL = 'family';
const RESERVED_LEVEL = 'reserved';

export function showDocumentLevel({ id, isLocked, isReserved = false }: FamilyDocument): void {
  const element = elementOf('document-level', HTMLElement);
  element.hidden = isLocked === true;
  element.dataset.shown = id;
  const { everyone, everyoneNote, legend, reserved, reservedNote } = documentLevelTexts;
  element.innerHTML = `<span class="level-legend">${legend}</span><div aria-label="${legend}" class="level-choices" role="group">${choiceHtml({ isChosen: !isReserved, level: FAMILY_LEVEL, text: everyone })}${choiceHtml({ icon: lockIconHtml('lock-drawing'), isChosen: isReserved, level: RESERVED_LEVEL, text: reserved })}</div><p class="level-note">${isReserved ? reservedNote : everyoneNote}</p>`;
}

export function startDocumentLevel(): void {
  const element = elementOf('document-level', HTMLElement);
  element.addEventListener('click', (event) => {
    const level = closestElement(event, '[data-level]')?.dataset.level;
    const { shown } = element.dataset;
    if (level != null && shown != null) {
      changeLevel(shown, level === RESERVED_LEVEL).catch(() => {
        pageAction('showToast')(documentLevelTexts.failure);
      });
    }
  });
}

async function changeLevel(id: string, isReserved: boolean): Promise<void> {
  const current = documentOf(id);
  if (current == null || (current.isReserved ?? false) === isReserved) {
    return;
  }
  showDocumentLevel({ ...current, isReserved });
  const failure = await saveDocumentLevel(id, isReserved);
  if (failure == null) {
    changeDocuments((document) => (document.id === id ? { ...document, isReserved } : document));
    pageAction('renderPanel')();
  } else {
    showDocumentLevel(current);
  }
  const { openToFamily, savedReserved } = documentLevelTexts;
  pageAction('showToast')(failure ?? (isReserved ? savedReserved : openToFamily));
}

function choiceHtml({ icon = '', isChosen, level, text }: LevelChoice): string {
  return `<button aria-pressed="${String(isChosen)}" class="level-choice" data-level="${level}" type="button">${icon}${text}</button>`;
}

function documentOf(id: string): FamilyDocument | null {
  return family().documents.find((document) => document.id === id) ?? null;
}

type LevelChoice = { icon?: string; isChosen: boolean; level: string; text: string };

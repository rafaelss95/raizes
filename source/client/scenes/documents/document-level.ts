import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import {
  DocumentAccess,
  isLockedDocument,
  isReservedDocument,
  writtenAccess,
} from '#source/client/family/document-access';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { closestElement } from '#source/client/scenes/camera/dialog-motion';
import { saveDocumentLevel } from '#source/client/scenes/documents/documents-client';
import { lockIconHtml } from '#source/client/scenes/documents/lock-look';
import { documentLevelTexts } from '#source/client/texts/documents-texts';
import { changeDocuments } from '#source/client/tree-changes/changes-store';

export function showDocumentLevel(document: FamilyDocument): void {
  const isReserved = isReservedDocument(document);
  const element = elementOf('document-level', HTMLElement);
  element.hidden = isLockedDocument(document);
  element.dataset.shown = document.id;
  const { everyone, everyoneNote, legend, reserved, reservedNote } = documentLevelTexts;
  element.innerHTML = `<span class="level-legend">${legend}</span><div aria-label="${legend}" class="level-choices" role="group">${choiceHtml({ isChosen: !isReserved, level: DocumentAccess.FAMILY, text: everyone })}${choiceHtml({ icon: lockIconHtml('lock-drawing'), isChosen: isReserved, level: DocumentAccess.RESERVED, text: reserved })}</div><p class="level-note">${isReserved ? reservedNote : everyoneNote}</p>`;
}

export function startDocumentLevel(): void {
  const element = elementOf('document-level', HTMLElement);
  element.addEventListener('click', (event) => {
    const access = writtenAccess({ access: closestElement(event, '[data-level]')?.dataset.level });
    const { shown } = element.dataset;
    if (access != null && shown != null) {
      changeLevel(shown, access).catch(() => {
        pageAction('showToast')(documentLevelTexts.failure);
      });
    }
  });
}

async function changeLevel(id: string, access: DocumentAccess): Promise<void> {
  const current = documentOf(id);
  if (current == null || (current.access ?? DocumentAccess.FAMILY) === access) {
    return;
  }
  showDocumentLevel({ ...current, access });
  const failure = await saveDocumentLevel(id, access);
  if (failure == null) {
    changeDocuments((document) => (document.id === id ? { ...document, access } : document));
    pageAction('renderPanel')();
  } else {
    showDocumentLevel(current);
  }
  const { openToFamily, savedReserved } = documentLevelTexts;
  pageAction('showToast')(
    failure ?? (isReservedDocument({ access }) ? savedReserved : openToFamily),
  );
}

function choiceHtml({ icon = '', isChosen, level, text }: LevelChoice): string {
  return `<button aria-pressed="${String(isChosen)}" class="level-choice" data-level="${level}" type="button">${icon}${text}</button>`;
}

function documentOf(id: string): FamilyDocument | null {
  return family().documents.find((document) => document.id === id) ?? null;
}

type LevelChoice = { icon?: string; isChosen: boolean; level: DocumentAccess; text: string };

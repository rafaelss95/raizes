import { isHidden } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';

const PAUSE_IN_MILLISECONDS = 300;
const redrawnBodies = [
  { bodyId: 'archive-body', dialogId: 'archive-modal' },
  { bodyId: 'dates-body', dialogId: 'dates-modal' },
  { bodyId: 'glossary-body', dialogId: 'glossary-modal' },
  { bodyId: 'kinship-body', dialogId: 'kinship-modal' },
  { bodyId: 'people-body', dialogId: 'people-modal' },
  { bodyId: 'progress-body', dialogId: 'progress-modal' },
  { bodyId: 'report-body', dialogId: 'report-modal' },
  { bodyId: 'questions-body', dialogId: 'questions-modal' },
  { bodyId: 'stories-body', dialogId: 'stories-modal' },
] as const;

export function startEmptyingDialogs(): void {
  for (const { bodyId, dialogId } of redrawnBodies) {
    const dialog = elementOf(dialogId, HTMLElement);
    const observer = new MutationObserver(() => {
      setTimeout(() => {
        if (isHidden(dialog)) {
          elementOf(bodyId, HTMLElement).replaceChildren();
        }
      }, PAUSE_IN_MILLISECONDS);
    });
    observer.observe(dialog, { attributeFilter: ['hidden'], attributes: true });
  }
}

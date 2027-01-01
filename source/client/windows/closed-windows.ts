import { isHidden } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';

const PAUSE_IN_MILLISECONDS = 300;
const redrawnBodies = [
  { bodyId: 'archive-body', windowId: 'archive-modal' },
  { bodyId: 'dates-body', windowId: 'dates-modal' },
  { bodyId: 'glossary-body', windowId: 'glossary-modal' },
  { bodyId: 'kinship-body', windowId: 'kinship-modal' },
  { bodyId: 'origins-body', windowId: 'origins-modal' },
  { bodyId: 'people-body', windowId: 'people-modal' },
  { bodyId: 'progress-body', windowId: 'progress-modal' },
  { bodyId: 'report-body', windowId: 'report-modal' },
  { bodyId: 'questions-body', windowId: 'questions-modal' },
  { bodyId: 'stories-body', windowId: 'stories-modal' },
] as const;

export function startEmptyingWindows(): void {
  for (const { bodyId, windowId } of redrawnBodies) {
    const windowElement = elementOf(windowId, HTMLElement);
    const observer = new MutationObserver(() => {
      setTimeout(() => {
        if (isHidden(windowElement)) {
          elementOf(bodyId, HTMLElement).replaceChildren();
        }
      }, PAUSE_IN_MILLISECONDS);
    });
    observer.observe(windowElement, { attributeFilter: ['hidden'], attributes: true });
  }
}

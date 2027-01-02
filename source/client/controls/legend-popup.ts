import { isInside } from '#source/client/controls/elements';
import { legendState } from '#source/client/controls/legend-state';
import { elementOf } from '#source/client/page/dom';

export function startLegendPopup(): void {
  const button = elementOf('legend-button', HTMLElement);
  const setOpen = (isOpen: boolean): void => {
    legendState.change({ isOpen });
    button.setAttribute('aria-expanded', String(isOpen));
  };
  setOpen(false);
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(!legendState.current().isOpen);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    const parts = [elementOf('legend-button', HTMLElement), elementOf('legend-place', HTMLElement)];
    if (!parts.some((part) => isInside(part, event))) {
      setOpen(false);
    }
  });
}

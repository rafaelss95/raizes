import { isInside } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';

export function startLegendPopup(): void {
  const button = elementOf('legend-button', HTMLElement);
  const popup = elementOf('legend-popup', HTMLElement);
  const setOpen = (isOpen: boolean): void => {
    popup.classList.toggle('open', isOpen);
    button.setAttribute('aria-expanded', String(isOpen));
  };
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(!popup.classList.contains('open'));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!isInside(popup, event) && !isInside(button, event)) {
      setOpen(false);
    }
  });
}

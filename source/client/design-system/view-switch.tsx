import type { ReactNode, RefObject } from 'react';
import { useLayoutEffect, useRef } from 'react';
import type { ViewIconName } from '#source/client/design-system/view-icon';
import { ViewIcon } from '#source/client/design-system/view-icon';

const CHOSEN_SELECTOR = '[aria-pressed="true"]';

export function ViewSwitch<T extends string>(props: ViewSwitchProps<T>): ReactNode {
  const group = useRef<HTMLFieldSetElement>(null);
  useMarker(group);
  return (
    <fieldset aria-label={props.label} className="views" data-element="views" ref={group}>
      {props.views.map(({ icon, id, text }) => (
        <button
          aria-pressed={id === props.chosenId}
          className="view-button"
          data-view={id}
          key={id}
          onClick={() => props.onChoose(id)}
          type="button"
        >
          <ViewIcon name={icon} />
          {text}
        </button>
      ))}
    </fieldset>
  );
}

function inPixels(length: number): string {
  return `${String(length)}px`;
}

function placeMarker(group: HTMLElement): void {
  const chosen = group.querySelector<HTMLElement>(CHOSEN_SELECTOR);
  if (chosen == null) {
    return;
  }
  const { offsetHeight, offsetLeft, offsetTop, offsetWidth } = chosen;
  group.style.setProperty('--marker-height', inPixels(offsetHeight));
  group.style.setProperty('--marker-left', inPixels(offsetLeft));
  group.style.setProperty('--marker-top', inPixels(offsetTop));
  group.style.setProperty('--marker-width', inPixels(offsetWidth));
}

function useMarker(group: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    if (group.current != null) {
      placeMarker(group.current);
    }
  });
  useLayoutEffect(() => {
    const { current: element } = group;
    if (element == null) {
      return;
    }
    const observer = new ResizeObserver(() => placeMarker(element));
    const buttons = [...element.children];
    for (const button of buttons) {
      observer.observe(button);
    }
    return (): void => {
      for (const button of buttons) {
        observer.unobserve(button);
      }
    };
  }, [group]);
}

type ViewChoice<T extends string> = { icon: ViewIconName; id: T; text: string };

type ViewSwitchProps<T extends string> = {
  chosenId: T | null;
  label: string;
  onChoose: (id: T) => void;
  views: ReadonlyArray<ViewChoice<T>>;
};

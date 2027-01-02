import { personInTree } from '#source/client/context-menu/tree-touch';
import { isKnownPerson } from '#source/client/family/family-store';

const personPlaces = [
  { key: 'id', selector: '[data-element="world"] [data-id]' },
  { key: 'focus', selector: '[data-element="reading-pane"] [data-focus]' },
  { key: 'personRow', selector: '[data-element="reading-pane"] [data-person-row]' },
  { key: 'goTo', selector: '[data-element="person-panel"] [data-go-to]' },
  { key: 'person', selector: '[data-element="timeline"] [data-person]' },
  { key: 'datePerson', selector: '[data-element="dates-body"] [data-date-person]' },
  { key: 'menuTarget', selector: '[data-menu-target]' },
  {
    key: 'goToPerson',
    selector:
      '[data-element="dates-body"] [data-go-to-person], [data-element="kinship-body"] [data-go-to-person]',
  },
];

export function personAtPoint(
  target: EventTarget | null,
  x: number,
  y: number,
): FoundPerson | null {
  if (!(target instanceof Element)) {
    return null;
  }
  const treePersonId = personInTree(target, x, y);
  if (treePersonId != null) {
    return { element: null, id: treePersonId };
  }
  for (const { key, selector } of personPlaces) {
    const element = target.closest<HTMLElement | SVGElement>(selector);
    const id = element?.dataset[key];
    if (isKnownPerson(id)) {
      return { element, id };
    }
  }
  return null;
}

export type FoundPerson = { element: HTMLElement | SVGElement | null; id: string };

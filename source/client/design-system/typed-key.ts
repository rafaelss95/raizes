import type { BaseUIEvent } from '@base-ui/react/types';
import type { KeyboardEvent } from 'react';

const SPACE = ' ';

export function isTypedKey(event: KeyboardEvent): boolean {
  return event.key.length === 1 && event.key !== SPACE && !isShortcut(event);
}

export function keepTyped(event: BaseUIEvent<KeyboardEvent>): void {
  if (isTypedKey(event)) {
    event.preventBaseUIHandler();
  }
}

function isShortcut({ altKey, ctrlKey, metaKey }: KeyboardEvent): boolean {
  return altKey || ctrlKey || metaKey;
}

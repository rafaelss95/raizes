import type { RenderResult } from '@testing-library/react';
import { cleanup, render, screen } from '@testing-library/react';
import type { Person } from '#source/client/family/family-types';
import { personOf } from '#source/client/family/family-store';
import { PersonSheet } from '#source/client/features/person-sheet/person-sheet';

export function chipIds(): ReadonlyArray<string | undefined> {
  return screen.queryAllByTestId('person-chip').map(({ dataset }) => dataset.goTo);
}

export function lineTexts(): ReadonlyArray<string> {
  return screen
    .queryAllByTestId('detail-line')
    .map(({ children }) => Array.from(children, ({ textContent }) => textContent).join('|'));
}

export function lineWith(label: string): string | undefined {
  return lineTexts().find((text) => text.startsWith(label));
}

export function showSheet(person: Person | string): RenderResult {
  cleanup();
  return render(<PersonSheet person={typeof person === 'string' ? personOf(person) : person} />);
}

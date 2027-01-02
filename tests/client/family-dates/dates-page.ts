import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { startDates } from '#source/client/family-dates/dates-window';
import { setFamily } from '#source/client/family/family-store';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { familyWithPerson } from '#tests/support/scene-family';

const TODAY = '2026-03-04';
export const familyWithBirthdayToday = familyWithPerson('father', { shortBirth: 'n. 04/03/1970' });
export const datesActions = {
  openCalendar: vi.fn<() => void>(),
  openDocument: vi.fn<(id: string) => void>(),
  openPerson: vi.fn<(id: string) => void>(),
  openTimeline: vi.fn<() => void>(),
};

export function datesOn(menuTarget: string): ReadonlyArray<HTMLElement> {
  return screen
    .getAllByRole('button')
    .filter(
      ({ dataset, ariaExpanded }) => ariaExpanded != null && dataset.menuTarget === menuTarget,
    );
}

export async function openDates(family: Family): Promise<void> {
  showScreenPage();
  showAddress('/');
  vi.useFakeTimers({ now: new Date(`${TODAY}T12:00`), toFake: ['Date'] });
  setFamily(family);
  viewState.rootId = 'child';
  setViewer('child');
  registerPageActions(datesActions);
  await settled(startDates);
  await settled(() => pageAction('openDates')());
}

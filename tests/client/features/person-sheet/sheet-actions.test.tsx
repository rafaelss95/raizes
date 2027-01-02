import { screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { panelCopy } from '#source/client/texts/panel-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { roleAs } from '#tests/support/access-role';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  setFamily(sampleFamily);
  viewState.rootId = 'child';
});

test('puts the other actions first, then the suggestion, and the main button last', () => {
  showSheet('father');
  const labels = [panelCopy.more, panelCopy.shortSuggest, panelCopy.viewAs('Beto')];
  const written = screen.getAllByRole('button').map(({ textContent }) => textContent);
  expect(written.filter((text) => labels.includes(text))).toStrictEqual(labels);
});

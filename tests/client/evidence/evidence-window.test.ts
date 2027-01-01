import { expect, test } from 'vitest';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { startEvidence } from '#source/client/evidence/evidence-window';
import { EvidenceStrength } from '#source/client/family/evidence-strength';
import { evidenceTexts } from '#source/client/texts/evidence-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlLike,
  controlOf,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';

test('explains the three strengths and marks the one that was pressed', () => {
  showControlsPage();
  showAddress('/');
  startEvidence();
  pageAction('openEvidence')(EvidenceStrength.WEAK);
  const text = controlOf('evidence-body').textContent;
  for (const { meaning, name } of Object.values(evidenceTexts.levels)) {
    expect(text).toContain(`${name}${meaning}`);
  }
  const { meaning } = evidenceTexts.levels[EvidenceStrength.WEAK];
  expect(controlLike({ data: { chosen: 'true' } }).textContent).toContain(meaning);
  expect(openWindows().get(WindowName.EVIDENCE)).toBe(EvidenceStrength.WEAK);
});

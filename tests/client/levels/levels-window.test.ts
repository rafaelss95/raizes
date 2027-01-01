import { expect, test } from 'vitest';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { firmestFirst } from '#source/client/family/path-level';
import { startLevels } from '#source/client/levels/levels-window';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { levelTexts } from '#source/client/texts/level-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlLike,
  controlOf,
  controlsLike,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { familyWith } from '#tests/support/linked-family';

const chosen = { data: { chosen: 'true' } };

test('explains every level, from the firmest to the weakest', () => {
  showControlsPage();
  showAddress('/');
  setFamily(familyWith({}));
  startLevels();
  pageAction('openLevels')();
  const text = controlOf('levels-body').textContent;
  const places = firmestFirst.map((level) =>
    text.indexOf(`${confidenceTexts.levels[level]}${levelTexts.meanings[level]}`),
  );
  expect(places).not.toContain(-1);
  expect(places).toStrictEqual(places.toSorted((one, other) => one - other));
  expect(controlsLike(chosen)).toHaveLength(0);
});

test('marks the level of the person and tells why', () => {
  showControlsPage();
  showAddress('/');
  const notes = ['Os pais são muito prováveis. Só lemos uma cópia. Falta o batismo.'];
  const parents = { parentageEvidence: Evidence.COPY, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ father: { notes, ...parents } }));
  startLevels();
  pageAction('openLevels')('father');
  const row = controlLike(chosen).textContent;
  expect(row).toContain(levelTexts.meanings[LinkLevel.VERY_PROBABLE]);
  expect(row).toContain('Só lemos uma cópia. Falta o batismo.');
  expect(openWindows().get(WindowName.LEVELS)).toBe('father');
});

test('marks the level of a sibling who is only probable', () => {
  showControlsPage();
  showAddress('/');
  const notes = ['O parentesco com Clara é provável. Só um relato. Falta o nome completo.'];
  setFamily(familyWith({ aunt: { notes, siblingProof: Proof.PROBABLE } }));
  startLevels();
  pageAction('openLevels')('aunt');
  expect(controlLike(chosen).textContent).toContain('Só um relato. Falta o nome completo.');
});

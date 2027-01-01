import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof, RelationshipKind } from '#source/client/family/family-types';
import { evidenceHtml } from '#source/client/panel/evidence';
import { panelCopy } from '#source/client/texts/panel-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const styles = { getPropertyValue: (name: string): string => `value of ${name}` };

beforeEach(() => {
  vi.stubGlobal('getComputedStyle', () => styles);
  vi.stubGlobal('document', { documentElement: null });
  setFamily({ ...sceneFamily, documents: [sampleDocument] });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('gathers what proves each fact under the name of the fact', () => {
  const html = evidenceHtml({
    ...personOf('grandfather'),
    birth: '02/03/1900 (livro 1)',
    relationships: [
      {
        date: '02/03/1948',
        documentIds: ['book'],
        kind: RelationshipKind.SPOUSE,
        name: 'Zilda Lago',
      },
    ],
  });
  expect(html).toContain(`${panelCopy.birth}</b><div class="origin">`);
  expect(html).toContain('Livro 1');
  expect(html).toContain('data-document="book"');
});

test('stays empty without anything to show', () => {
  const person = {
    ...personOf('child'),
    birth: '02/03/1900',
    isDeceased: true,
    proof: Proof.DOCUMENT,
    relationships: [],
  };
  expect(evidenceHtml(person)).toBeNull();
});

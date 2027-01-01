import { beforeEach, expect, test } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { godchildrenOf } from '#source/client/family/godparents';
import { godchildLines, godparentLines } from '#source/client/panel/godparent-lines';
import { godparentTexts, godparentWithRemark } from '#source/client/texts/godparent-texts';
import { familyWith } from '#tests/support/linked-family';

const outsider = { name: 'Rui <Porto>', note: 'Neighbor.' };

beforeEach(() =>
  setFamily(
    familyWith({
      aunt: { godchildren: [{ name: 'Nico' }] },
      child: { godparents: [{ isProbable: true, personId: 'aunt' }, outsider] },
    }),
  ),
);

test('links a godparent of the tree and writes the name of the others', () => {
  const [html = ''] = godparentLines(personOf('child'));
  expect(html).toContain(godparentTexts.godparents);
  expect(html).toContain('data-go-to="aunt">Eva do Bosque</button>');
  expect(html).toContain(`${godparentTexts.probable}.`);
  expect(html).toContain('data-godparent="Rui &lt;Porto&gt;">Rui &lt;Porto&gt;</button>');
  expect(html).toContain('>Neighbor.</div>');
});

test('writes one line under two godparents who are a couple', () => {
  const godparents = [{ name: 'Rui' }, { name: 'Ana', spouse: 'Rui' }];
  const html = godparentLines({ ...personOf('child'), godparents }).join('');
  expect(html.indexOf(godparentTexts.couple)).toBe(html.lastIndexOf(godparentTexts.couple));
  expect(html).toContain(godparentTexts.couple);
  expect(html).not.toContain(godparentTexts.spouseOf('Rui'));
});

test('lists the godchildren of the tree before the others', () => {
  expect(godchildrenOf(personOf('aunt'))).toStrictEqual([
    { isProbable: true, personId: 'child' },
    { name: 'Nico' },
  ]);
  const html = godchildLines(personOf('aunt')).join('');
  expect(html).toContain(godparentTexts.godchildren);
  expect(html).toContain('<li><div>Nico</div></li>');
});

test('writes nothing for someone with neither', () => {
  expect(godparentLines(personOf('father'))).toStrictEqual([]);
  expect(godchildLines(personOf('father'))).toStrictEqual([]);
});

test('writes the remark between parentheses in a running text', () => {
  expect(godparentWithRemark('Rui', outsider)).toBe('Rui (Neighbor)');
  expect(godparentWithRemark('Rui', { name: 'Rui' })).toBe('Rui');
});

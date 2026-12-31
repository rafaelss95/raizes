import { beforeEach, expect, test } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { textWithTellersHtml } from '#source/client/panel/people-in-text';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
});

function linkedIds(text: string): ReadonlyArray<string | undefined> {
  return [...textWithTellersHtml(text).matchAll(/data-go-to="(?<id>[^"]+)"/gu)].map(
    ({ groups }) => groups?.id,
  );
}

test('links the people who told a fact and leaves the rest as text', () => {
  const [father, mother] = [personOf('father').name, personOf('mother').name];
  expect(linkedIds(father)).toStrictEqual(['father']);
  expect(linkedIds(`${mother} e ${father}`)).toStrictEqual(['mother', 'father']);
  expect(linkedIds(`Informado por ${father}`)).toStrictEqual(['father']);
  expect(linkedIds(`${father} e Jornal <1>`)).toStrictEqual(['father']);
  expect(textWithTellersHtml(`${father} e Jornal <1>`)).toContain(' e Jornal &lt;1&gt;');
});

test('links nobody in the title of a document or in a longer name', () => {
  const { name } = personOf('father');
  expect(linkedIds(`Certidão de ${name}`)).toStrictEqual([]);
  expect(linkedIds(`${name} Neto`)).toStrictEqual([]);
  expect(textWithTellersHtml('Caderno <1>')).toBe('Caderno &lt;1&gt;');
});

test('links nobody when two people have the same name', () => {
  const { name } = personOf('father');
  const people = [sampleFamily.people, { ...personOf('mother'), id: 'namesake', name }].flat();
  setFamily({ ...sampleFamily, people });
  expect(linkedIds(name)).toStrictEqual([]);
});

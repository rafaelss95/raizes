import { beforeEach, expect, test } from 'vitest';
import type { StoryPart } from '#source/client/stories/branch-story';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { guestFamily } from '#source/client/guest/guest-family';
import { branchStory } from '#source/client/stories/branch-story';
import { replacedNames } from '#source/client/stories/story-names';
import { storyFamily, storyFamilyWith } from '#tests/support/story-family';

beforeEach(() => {
  setFamily(storyFamily);
});

function plain(text: string): string {
  return replacedNames(text, (_id, name) => name);
}

function partsOf(branchId: string): ReadonlyArray<StoryPart> {
  return branchStory(branchId).map((part) =>
    Object.assign(structuredClone(part), {
      paragraphs: part.paragraphs.map((paragraph) => plain(paragraph)),
      warnings: part.warnings.map((warning) => plain(warning)),
    }),
  );
}

function wholeText(): string {
  return partsOf('lago')
    .flatMap(({ paragraphs }) => paragraphs)
    .join('\n');
}

test('tells a line from its oldest couple to the person of the branch', () => {
  const [main] = partsOf('lago');
  expect(main?.paragraphs).toMatchInlineSnapshot(`
    [
      "A linha começa com Abel Lago e Alba Vale. Abel e Alba eram naturais da Vila (Longe).",
      "Bruno Lago, filho deles, nasceu na Vila em março de 1850 e foi batizado lá no mesmo mês. Em 1880 era lavrador. Foi capitão. Nesta linha, Bruno é a primeira pessoa com um lugar registrado no Brasil. Em abril de 1880, aos 30 anos, casou-se no Porto (Norte) com Celia Serra, de 20 anos. Celia nasceu em janeiro de 1860. Era provavelmente filha de Dario Serra. Dario era ferreiro. Dario faleceu em fevereiro de 1890, segundo a família. Tiveram Fausto. É provável que também tenham tido: Elias. A família conta também: Gina. Bruno casou-se de novo em fevereiro de 1910. Bruno faleceu no Porto antes de junho de 1920.",
      "Elias Lago, provável filho deles, nasceu provavelmente em maio de 1885. Com Hilda Bosque, foi pai de Lucas. A família de Hilda tem história própria, mais abaixo.",
      "Depois vem Lucas Lago, filho deles. Com Nina Vale, foi pai de Otto. Segundo a família, Lucas teve também uma irmã: Marta. Aqui o ramo Lago se junta ao ramo Vale, de Nina Vale.",
    ]
  `);
});

test('gives the family of a wife its own part', () => {
  const [, wife] = partsOf('lago');
  expect(wife).toMatchInlineSnapshot(`
    {
      "id": "wife",
      "paragraphs": [
        "A linha começa com Jonas Bosque. Depois vem Igor Bosque, filho dele segundo um livro.",
        "Hilda Bosque, filha dele, era natural do Porto (Norte), onde foi batizada em agosto de 1890. Aqui esta linha se junta à de Elias Lago.",
      ],
      "route": "Por onde passou: Porto",
      "summary": "",
      "title": "De onde veio Hilda Bosque",
      "warnings": [
        "Tudo o que vem antes de Igor Bosque depende de um vínculo que só está em livro: o dos pais dele.",
      ],
    }
  `);
});

test('sums up the branch and warns about the links without proof', () => {
  const [main] = partsOf('lago');
  expect([main?.summary, main?.route, main?.warnings]).toMatchInlineSnapshot(`
    [
      "A árvore traz 9 antepassados de Lucas, em 3 gerações. A data exata mais antiga é de março de 1850.",
      "Por onde passou: Vila, Porto",
      [
        "Tudo o que vem antes de Elias Lago depende de um vínculo provável, ainda sem prova: o dos pais dele.",
      ],
    ]
  `);
});

test('says that a part depends on a weak link below it', () => {
  setFamily(storyFamilyWith({ heir: { parentageProof: Proof.FAMILY } }));
  expect(partsOf('lago').map(({ warnings }) => warnings)).toMatchInlineSnapshot(`
    [
      [
        "Tudo o que vem antes de Elias Lago depende de um vínculo provável, ainda sem prova: o dos pais dele.",
        "Tudo o que vem antes de Lucas Lago depende de um vínculo contado pela família, ainda sem documento: o dos pais dele.",
      ],
      [
        "Esta parte inteira depende de um vínculo contado pela família, ainda sem documento: o dos pais de Lucas Lago.",
        "Tudo o que vem antes de Igor Bosque depende de um vínculo que só está em livro: o dos pais dele.",
      ],
    ]
  `);
});

test('changes with the data', () => {
  setFamily(
    storyFamilyWith({
      son: { parentageProof: Proof.CERTIFICATE },
      traveler: { death: '05/06/1920', deathProof: Proof.CERTIFICATE },
    }),
  );
  const text = wholeText();
  expect(text).toContain('Elias Lago, filho deles, nasceu');
  expect(text).toContain('Bruno faleceu no Porto em junho de 1920, aos 70 anos.');
});

test('tells a guest no date of someone alive', () => {
  const family = storyFamilyWith({
    heir: { birth: '03/04/1950', birthProof: Proof.CERTIFICATE, marriage: '05/06/1975' },
    partner: { marriage: '05/06/1975' },
  });
  setFamily(family);
  expect(wholeText()).toMatch(/1950.*1975/u);
  setFamily(guestFamily(family));
  expect(wholeText()).toContain('Lucas Lago');
  expect(wholeText()).not.toMatch(/1950/u);
  expect(partsOf('lago').at(0)?.paragraphs.at(-1)).not.toContain('1975');
});

test('tells one name alone when nobody older is known', () => {
  expect(partsOf('vale')).toStrictEqual([
    {
      id: 'partner',
      paragraphs: [
        'A linha começa com Nina Vale. Com Lucas Lago, foi mãe de Otto. Aqui o ramo Vale se junta ao ramo Lago, de Lucas Lago.',
      ],
      route: '',
      summary: '',
      title: '',
      warnings: [],
    },
  ]);
  expect(branchStory('unknown')).toStrictEqual([]);
});

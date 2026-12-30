import { beforeEach, expect, test } from 'vitest';
import type { StoryPart } from '#source/client/stories/branch-story';
import { setFamily } from '#source/client/family/family-store';
import { Proof, RelationshipKind } from '#source/client/family/family-types';
import { guestFamily } from '#source/client/guest/guest-family';
import { branchStory } from '#source/client/stories/branch-story';
import { replacedNames } from '#source/client/stories/story-names';
import { spouseOf } from '#tests/support/relationships';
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
      "Esta linha começa com Abel Lago e Alba Vale. Os dois eram naturais da Vila (Longe).",
      "É com Bruno Lago, filho deles, que esta linha aparece pela primeira vez no Brasil. Ele nasceu na Vila em março de 1850 e foi batizado lá no mesmo mês. Foi capitão. Em abril de 1880 já estava no Porto (Norte). Era lavrador, tinha 30 anos e se casou com Celia Serra, de 20. Celia nasceu em janeiro de 1860. Era provavelmente filha de Dario Serra. Dario era ferreiro. Dario faleceu em fevereiro de 1890, segundo a família. Tiveram Fausto. É provável que também tenham tido: Elias. A família confirma também: Gina. Bruno casou-se de novo em fevereiro de 1910. Bruno faleceu no Porto antes de junho de 1920.",
      "Elias Lago, provável filho deles, nasceu provavelmente em maio de 1885. Com Hilda Bosque, foi pai de Lucas. A família de Hilda tem história própria, mais adiante.",
      "A linha segue com Lucas Lago, filho deles. Teve Otto com Nina Vale. Segundo a família, Lucas teve também uma irmã: Marta. É aqui que o ramo Lago encontra o ramo Vale, de Nina Vale.",
    ]
  `);
});

test('gives the family of a wife its own part', () => {
  const [, wife] = partsOf('lago');
  expect(wife).toMatchInlineSnapshot(`
    {
      "id": "wife",
      "paragraphs": [
        "O nome mais antigo que a árvore traz nesta linha é Jonas Bosque. Em seguida aparece Igor Bosque, provável filho dele.",
        "Filha dele, Hilda Bosque era natural do Porto (Norte), onde foi batizada em agosto de 1890. É aqui que esta linha encontra a de Elias Lago.",
      ],
      "route": "Por onde passou: Porto",
      "summary": "",
      "title": "De onde veio Hilda Bosque",
      "warnings": [
        "Tudo o que vem antes de Igor Bosque depende de um vínculo provável, ainda sem prova: o dos pais dele.",
      ],
    }
  `);
});

test('sums up the branch and warns about the links without proof', () => {
  const [main] = partsOf('lago');
  expect([main?.summary, main?.route, main?.warnings]).toMatchInlineSnapshot(`
    [
      "A árvore traz 9 antepassados de Lucas, em 3 gerações. A data exata mais antiga é de março de 1850.",
      "Por onde passou: Vila e Porto",
      [
        "Tudo o que vem antes de Elias Lago depende de um vínculo provável, ainda sem prova: o dos pais dele.",
      ],
    ]
  `);
});

test('tells the marriages with who has no page', () => {
  const kind = RelationshipKind.SPOUSE;
  const zilda = { date: '1870', kind, name: 'Zilda Serra', proof: Proof.PROBABLE };
  const yara = { date: '02/03/1875', kind, name: 'Yara Serra' };
  setFamily(
    storyFamilyWith({
      founder: { relationships: [{ kind, name: 'Xenia Vale' }] },
      traveler: { relationships: [zilda, yara, spouseOf('bride')] },
    }),
  );
  const text = wholeText();
  expect(text).toContain(
    'Bruno teve outros dois casamentos: com Zilda Serra, em 1870 (provável); com Yara Serra, em março de 1875.',
  );
  expect(text).toContain('Abel teve outro casamento: com Xenia Vale.');
});

test('does not call a union a marriage', () => {
  const union = { kind: RelationshipKind.COMPANION, name: 'Xenia Vale' };
  setFamily(storyFamilyWith({ founder: { relationships: [union] } }));
  const text = wholeText();
  expect(text).toContain('Abel teve uma união, sem casamento: com Xenia Vale.');
});

test('says that a part depends on a weak link below it', () => {
  setFamily(storyFamilyWith({ heir: { parentageProof: Proof.PROBABLE } }));
  expect(partsOf('lago').map(({ warnings }) => warnings)).toMatchInlineSnapshot(`
    [
      [
        "Tudo o que vem antes de Elias Lago depende de um vínculo provável, ainda sem prova: o dos pais dele.",
        "Tudo o que vem antes de Lucas Lago depende de um vínculo provável, ainda sem prova: o dos pais dele.",
      ],
      [
        "Esta parte inteira depende de um vínculo provável, ainda sem prova: o dos pais de Lucas Lago.",
        "Tudo o que vem antes de Igor Bosque depende de um vínculo provável, ainda sem prova: o dos pais dele.",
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
  expect(text).toContain('Em junho de 1920, aos 70 anos, Bruno faleceu no Porto.');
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
        'O nome mais antigo que a árvore traz nesta linha é Nina Vale. Teve Otto com Lucas Lago. É aqui que o ramo Vale encontra o ramo Lago, de Lucas Lago.',
      ],
      route: '',
      summary: '',
      title: '',
      warnings: [],
    },
  ]);
  expect(branchStory('unknown')).toStrictEqual([]);
});

test('tells the day a couple shares only once', () => {
  const death = 'Antes de 05/06/1880';
  setFamily(storyFamilyWith({ founder: { death }, foundress: { death } }));
  expect(wholeText()).toContain('Abel e Alba faleceram antes de junho de 1880.');
});

test('tells the wedding of who came from abroad without a work or an age', () => {
  setFamily(
    storyFamilyWith({
      traveler: { birth: '', birthProof: Proof.ORIGINAL, details: [], shortBirth: '' },
    }),
  );
  expect(wholeText()).toContain(
    'Em abril de 1880 já estava no Porto (Norte). Foi lá que se casou com Celia Serra, de 20 anos.',
  );
});

test('says how sure a wedding is', () => {
  setFamily(storyFamilyWith({ traveler: { marriageProof: Proof.PROBABLE } }));
  expect(wholeText()).toContain('se casou provavelmente no Porto (Norte) com Celia Serra');
  setFamily(storyFamilyWith({ traveler: { marriageProof: Proof.FAMILY } }));
  expect(wholeText()).toContain('de 20 anos, segundo a família.');
});

test('tells the probable siblings apart from the others', () => {
  setFamily(
    storyFamilyWith({
      heir: { siblings: ['sister', 'partner'] },
      sister: { siblingProof: Proof.PROBABLE, siblings: ['heir'] },
    }),
  );
  const text = wholeText();
  expect(text).toContain('Segundo a família, Lucas teve também uma irmã: Nina Vale.');
  expect(text).toContain('Segundo a família, Lucas pode ter tido também uma irmã: Marta.');
});

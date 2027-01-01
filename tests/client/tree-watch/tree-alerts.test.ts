import { expect, test } from 'vitest';
import type { Family, FamilyDocument, Person } from '#source/client/family/family-types';
import { LifeFact, RelationshipKind } from '#source/client/family/family-types';
import { alertTitle } from '#source/client/texts/tree-watch-texts';
import { AlertKind } from '#source/client/tree-watch/alert-types';
import { treeAlerts } from '#source/client/tree-watch/tree-alerts';
import { familyDocument } from '#tests/support/drive-family';
import { familyWith } from '#tests/support/linked-family';

const DAY_IN_MILLISECONDS = 86_400_000;
const MONTH_COUNT = 4;
const TODAY = Date.parse('2026-01-01') / DAY_IN_MILLISECONDS;
const grandparents = [{ kind: RelationshipKind.SPOUSE, partnerId: 'grandmother' }];

function familyOf(changes: PersonChanges, documents: ReadonlyArray<FamilyDocument> = []): Family {
  return { ...familyWith(changes), documents };
}

function idOf(birth: string): string | undefined {
  const family = familyOf({ child: { birth: '02/03/2001' }, mother: { birth } });
  return treeAlerts(family, TODAY).at(0)?.id;
}

function titlesOf(family: Family): ReadonlyArray<string> {
  const names = new Map(family.people.map(({ id, name }) => [id, name]));
  return treeAlerts(family, TODAY).map((alert) => alertTitle(alert, names));
}

test.each<readonly [string, PersonChanges]>([
  [
    'Clara do Bosque tinha cerca de 9 anos quando Ana Clara do Bosque Lago nasceu',
    { child: { birth: '02/03/2001' }, mother: { birth: '05/06/1991, Porto' } },
  ],
  [
    'Clara do Bosque tinha cerca de 60 anos quando Ana Clara do Bosque Lago nasceu',
    { child: { birth: '02/03/2001' }, mother: { birth: '05/06/1940' } },
  ],
  [
    'Beto Lago tinha menos de um ano quando Ana Clara do Bosque Lago nasceu',
    { child: { birth: '02/03/2001' }, father: { birth: 'Depois de 2005' } },
  ],
  [
    'Beto Lago nasceu depois da morte de Gil Lago Filho',
    { father: { birth: '01/01/1970' }, grandfather: { death: '01/02/1969' } },
  ],
  [
    'Beto Lago nasceu depois da morte de Helena Serra Lago',
    { father: { birth: 'março/1970' }, grandmother: { death: '27/02/1970' } },
  ],
  [
    'Gil Lago Filho casou com cerca de 10 anos',
    { grandfather: { birth: '01/02/1930', marriage: '05/05/1940' } },
  ],
  [
    'Gil Lago Filho viveu cerca de 119 anos',
    { grandfather: { birth: '01/02/1880', death: '01/03/1999' } },
  ],
  [
    'Helena Serra Lago teria cerca de 115 anos e não tem óbito na ficha',
    { grandmother: { birth: '1910' } },
  ],
  [
    'A data do óbito de Gil Lago Filho vem antes da data do casamento',
    { grandfather: { death: '01/03/1950', marriage: '01/03/1955' } },
  ],
  [
    'A data do batismo de Gil Lago Filho vem antes da data do nascimento',
    { grandfather: { baptism: '01/01/1930', birth: '01/02/1930' } },
  ],
  [
    'O casamento de Gil Lago Filho e Helena Serra Lago tem duas datas',
    { grandfather: { marriage: '01/03/1955' }, grandmother: { marriage: '01/03/1956' } },
  ],
])('finds: %s', (title, changes) => {
  expect(titlesOf(familyOf(changes))).toStrictEqual([title]);
});

test.each([
  [MONTH_COUNT, '01/01/1960', '01/05/1960'],
  [0, '01/01/1960', '20/01/1960'],
])('finds siblings born with %i months between them', (amount, first, second) => {
  const family = familyOf({
    aunt: { birth: first, mother: 'grandmother' },
    father: { birth: second },
  });
  expect(treeAlerts(family, TODAY)).toMatchObject([
    { amount, kind: AlertKind.CLOSE_SIBLINGS, personIds: ['aunt', 'father'] },
  ]);
});

test.each<readonly [string, PersonChanges]>([
  ['an approximate birth', { child: { birth: '1951' }, mother: { birth: 'Por volta de 1941' } }],
  [
    'a birth soon after the death of the father',
    { father: { birth: '01/05/1970' }, grandfather: { death: '01/02/1970' } },
  ],
  [
    'a limit that leaves room',
    { father: { birth: '1960' }, grandfather: { birth: 'Antes de 1940' } },
  ],
  [
    'twins',
    { aunt: { birth: '01/01/1960', mother: 'grandmother' }, father: { birth: '02/01/1960' } },
  ],
  [
    'a second marriage',
    {
      grandfather: {
        details: [{ fact: LifeFact.LATER_MARRIAGE, label: 'Casamento', text: '01/01/1980' }],
        marriage: '01/01/1960',
      },
      grandmother: { marriage: '1960' },
    },
  ],
  ['a person known to be dead without a date', { grandfather: { birth: '1850' } }],
  ['a text without a date', { child: { birth: 'Desconhecido' }, mother: { birth: 'agost/1999' } }],
  [
    'an age told in a note',
    {
      grandfather: {
        birth: '01/02/1930',
        marriage: '05/05/1940',
        notes: ['Casou aos 10 anos, como diz o registro.'],
      },
    },
  ],
  [
    'close siblings told in a note',
    {
      aunt: { birth: '01/01/1960', mother: 'grandmother' },
      father: { birth: '01/06/1960', notes: ['Nasceu prematuro.'] },
    },
  ],
  [
    'two dates told in a note',
    {
      grandfather: {
        marriage: '01/03/1955',
        notes: ['Um papel diz 01/03/1955 e outro 01/03/1956.'],
      },
      grandmother: { marriage: '01/03/1956' },
    },
  ],
])('stays quiet about %s', (_name, changes) => {
  expect(titlesOf(familyOf(changes))).toStrictEqual([]);
});

test('finds a person who is in the tree twice', () => {
  const repeated = familyOf({
    aunt: { father: 'grandfather', name: 'Thereza Lago' },
    father: { name: 'Tereza Vale Lago' },
  });
  expect(titlesOf(repeated)).toStrictEqual([
    'Tereza Vale Lago e Thereza Lago podem ser a mesma pessoa',
  ]);
  const apart = [
    familyOf({ aunt: { name: 'Beto Lago' } }),
    familyOf({
      aunt: { birth: '1990', father: 'grandfather', name: 'Beto Lago' },
      father: { birth: '1950' },
    }),
    familyOf({
      aunt: { birth: '1990', father: 'grandfather', name: 'Beto Lago' },
      father: { death: '1980' },
    }),
    familyOf({
      aunt: { father: 'grandfather', name: 'Beto Lago', notes: ['O irmão tinha o mesmo nome.'] },
    }),
    familyOf({ grandfather: { name: 'Beto Lago' } }),
  ];
  for (const family of apart) {
    expect(titlesOf(family)).toStrictEqual([]);
  }
});

test('compares the record with what the document says', () => {
  const baptism = familyDocument('baptism', 'Batismo de Gil Lago, filho de Rui', {
    modernText: 'Aos 5 de março de 1930, batizei Gil.',
    ownerIds: ['grandfather'],
    year: '1930',
  });
  const wrong = { grandfather: { baptism: '15/03/1930' } };
  expect(titlesOf(familyOf(wrong, [baptism]))).toStrictEqual([
    'A data do batismo de Gil Lago Filho não é a mesma no documento',
  ]);
  const quiet = [
    [{ grandfather: { baptism: '05/03/1930' } }, {}],
    [{ grandfather: { baptism: '1930' } }, {}],
    [wrong, { isClue: true }],
    [wrong, { kind: 'Carta' }],
    [wrong, { title: 'Batismo de Rui, filho de Gil' }],
    [wrong, { ownerIds: [] }],
    [wrong, { modernText: 'Aos 5 de germinal de 1930.' }],
    [{ grandfather: { baptism: '15/03/1930', notes: ['O livro diz 05/03/1930.'] } }, {}],
  ] as const;
  for (const [changes, document] of quiet) {
    expect(titlesOf(familyOf(changes, [{ ...baptism, ...document }]))).toStrictEqual([]);
  }
});

test('compares the marriage, the birth, and the death with their documents', () => {
  const wedding = familyDocument('wedding', 'Casamento', {
    kind: 'Casamento',
    modernText: 'Casaram em 7 de maio de 1955.',
    ownerIds: ['grandfather', 'grandmother'],
    year: '1955',
  });
  const birth = familyDocument('birth', 'Nascimento de Gil', {
    kind: 'Nascimento',
    modernText: 'Nasceu em 2 de fevereiro de 1930.',
    ownerIds: ['grandfather'],
    year: '1930',
  });
  const death = familyDocument('death', 'Óbito de Gil', {
    kind: 'Óbito',
    modernText: 'Em 3 de abril de 1999 faleceu Gil, com 80 anos, casado há 44 anos.',
    ownerIds: ['grandfather'],
    year: '1999',
  });
  const family = familyOf(
    {
      grandfather: {
        birth: '01/02/1930',
        death: '03/04/1999',
        marriage: '06/05/1955',
        relationships: grandparents,
      },
    },
    [wedding, birth, death],
  );
  expect(titlesOf(family)).toStrictEqual([
    'A data do casamento de Gil Lago Filho e Helena Serra Lago não é a mesma no documento',
    'A data do nascimento de Gil Lago Filho não é a mesma no documento',
    'A idade de Gil Lago Filho no óbito não combina com o nascimento',
  ]);
});

test('keeps the same warning when only the words change, and gives another to a new date', () => {
  const first = idOf('05/06/1991, Porto');
  expect(first).toMatch(/^young-parent-[\da-z]+$/u);
  expect(idOf('05/06/1991 (informado pela família)')).toBe(first);
  expect(idOf('05/06/1992')).not.toBe(first);
});

type PersonChanges = Readonly<Record<string, Partial<Person>>>;

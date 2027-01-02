import type { Relationship } from '#source/client/family/family-types';
import type { Handwriting } from '#source/client/family/portrait';
import type { StoredPerson } from '#source/family-file/stored-family';
import {
  Evidence,
  LifeFact,
  OriginKind,
  Proof,
  RelationshipKind,
  Sex,
} from '#source/client/family/family-types';

const COUPLE_LENGTH = 2;
const DAY_COUNT = 28;
const FIRST_ANCESTOR_OF_OLD_WORLD = 32;
const FIRST_DECEASED_PLACE = 4;
const FIRST_WRITTEN_IN_CHURCH = 16;
const LATEST_BIRTH_YEAR = 1990;
const LIFE_LENGTH_STEP = 7;
const LIFE_LENGTH_VARIETY = 31;
const MARRIAGE_AGE_IN_YEARS = 24;
const MONTH_COUNT = 12;
const SHORTEST_LIFE_IN_YEARS = 55;
const TWO_DIGITS = 2;
const YEAR_VARIETY = 5;
const YEARS_BETWEEN_GENERATIONS = 29;
const placeIds = ['mansa', 'sereno', 'conchas', 'claro'];
const cities = ['Lagoa Mansa/SP', 'Monte Sereno/SP', 'Porto das Conchas/BA', 'Campo Claro/SP'];
const couples = [
  ['formerpartner', 'motherbrother'],
  ['spouse', 'line1'],
  ['twinpartner', 'twinsister'],
];
const coupleKinds = new Map([
  ['formerpartner', RelationshipKind.FORMER_SPOUSE],
  ['twinpartner', RelationshipKind.COMPANION],
]);
const names = new Map([
  [1, 'Alma Lago'],
  [2, 'Davi Lago'],
  [3, 'Gilda Bosque'],
  [4, 'Fausto Lago'],
  [5, 'Celina da Serra'],
  [6, 'Otto Bosque'],
  [7, 'Elza do Vale'],
  [8, 'Heitor Lago'],
  [9, 'Iracema Pomar'],
  [10, 'Ivo da Serra'],
  [11, 'Noêmia Campina'],
  [12, 'Caio Bosque'],
  [13, 'Odete da Ladeira'],
  [14, 'Nestor do Vale'],
  [15, 'Alma do Outeiro'],
  [16, 'Nestor Lago Penedo'],
  [17, 'Zulmira Capim'],
  [18, 'Davi Pomar'],
  [19, 'Celina Alvorada'],
  [20, 'Saul da Serra'],
  [21, 'Gilda da Fonte'],
  [22, 'Otto Campina'],
  [23, 'Elza Salgueiro'],
  [24, 'Saul Bosque'],
  [25, 'Iracema das Dunas'],
  [26, 'Fausto da Ladeira'],
  [27, 'Noêmia Cordilheira'],
  [28, 'Heitor do Vale'],
  [29, 'Odete do Recife'],
  [30, 'Ivo do Outeiro'],
  [31, 'Zulmira Pinhal'],
  [32, 'Saul Lago'],
  [33, 'Odete Penedo'],
  [34, 'Caio Capim'],
  [35, 'Gilda Alvorada'],
  [40, 'Nestor da Serra'],
  [41, 'Celina da Fonte'],
  [56, 'Davi do Vale'],
  [57, 'Elza Cordilheira'],
  [64, 'Otto Lago'],
  [65, 'Iracema do Recife'],
]);
const places = [...names.keys()];
const ancestorPlaces = new Set(places);
const ancestorChanges = new Map<number, Partial<StoredPerson>>([
  [
    1,
    {
      birth: '12/05/1990, Lagoa Mansa/SP',
      origin: { kind: OriginKind.HOME, placeId: 'mansa' },
      relationships: [partnerOf('spouse')],
    },
  ],
  [
    4,
    {
      death: '20/05/1999, Monte Sereno/SP',
      details: [
        { label: 'Profissão', text: 'Marceneiro da oficina da estação.' },
        { fact: LifeFact.LATER_MARRIAGE, label: 'Segundo casamento', text: '14/02/1971' },
      ],
      notes: [
        'Tocava clarinete na banda da cidade e guardava as partituras em uma caixa de charutos.',
        'Mudou de casa três vezes na mesma rua.',
      ],
      relationships: [
        partnerOf('line5'),
        {
          date: '14/02/1971',
          kind: RelationshipKind.SPOUSE,
          name: 'Palmira Capim',
          place: 'Campo Claro, SP, Brasil',
          proof: Proof.CERTIFICATE,
        },
      ],
    },
  ],
  [8, { handwriting: writtenIn('doc-02', 1, 'Tinha vinte e quatro anos e era lavrador.') }],
  [
    9,
    {
      godparents: [
        { personId: 'line16' },
        { name: 'Quitéria Salgueiro', note: 'Vizinha da fazenda.' },
      ],
      handwriting: writtenIn('doc-02', 3),
    },
  ],
  [
    10,
    {
      notes: ['Os pais vieram de uma lista que só traz o primeiro nome do filho.'],
      parentageEvidence: Evidence.MATCH,
      parentageProof: Proof.PROBABLE,
    },
  ],
  [
    14,
    {
      notes: ['Os pais estão em duas listas de moradores que combinam na idade e na casa.'],
      parentageEvidence: Evidence.PAPERS,
      parentageProof: Proof.PROBABLE,
    },
  ],
  [
    16,
    {
      handwriting: writtenIn('doc-01', 3),
      mentions: [{ title: 'Almanaque da comarca', year: '1888' }],
    },
  ],
  [22, { parentageProof: Proof.BOOK }],
  [32, { handwriting: writtenIn('doc-01', 4) }],
]);
const relatives = [
  { id: 'spouse', name: 'Breno Salina', sex: Sex.MALE, year: 1988 },
  {
    id: 'firstchild',
    name: 'Lia Lago Salina',
    parents: ['spouse', 'line1'],
    sex: Sex.FEMALE,
    year: 2016,
  },
  {
    id: 'secondchild',
    name: 'Téo Lago Salina',
    parents: ['spouse', 'line1'],
    sex: Sex.MALE,
    year: 2019,
  },
  { id: 'sister', name: 'Dora Lago', parents: ['line2', 'line3'], sex: Sex.FEMALE, year: 1993 },
  { id: 'brother', name: 'Ravi Lago', parents: ['line2', 'line3'], sex: Sex.MALE, year: 1996 },
  { id: 'niece', name: 'Maia Lago', parents: ['brother', null], sex: Sex.FEMALE, year: 2021 },
  {
    id: 'twinbrother',
    name: 'Clóvis Lago',
    parents: ['line4', 'line5'],
    sex: Sex.MALE,
    year: 1957,
  },
  {
    id: 'twinsister',
    name: 'Clara Lago',
    parents: ['line4', 'line5'],
    sex: Sex.FEMALE,
    year: 1957,
  },
  { id: 'twinpartner', name: 'Jonas Pinhal', sex: Sex.MALE, year: 1955 },
  {
    id: 'cousin',
    name: 'Nara Pinhal',
    parents: ['twinpartner', 'twinsister'],
    sex: Sex.FEMALE,
    year: 1984,
  },
  { id: 'cousinchild', name: 'Ugo Pinhal', parents: [null, 'cousin'], sex: Sex.MALE, year: 2012 },
  {
    id: 'motherbrother',
    name: 'Levi do Vale Bosque',
    parents: ['line6', 'line7'],
    sex: Sex.MALE,
    year: 1966,
  },
  { id: 'formerpartner', name: 'Selma das Dunas', sex: Sex.FEMALE, year: 1968 },
  {
    id: 'mothercousin',
    name: 'Iris Bosque',
    parents: ['motherbrother', 'formerpartner'],
    sex: Sex.FEMALE,
    year: 1994,
  },
  {
    death: '03/09/1931, Lagoa Mansa/SP',
    id: 'oldaunt',
    name: 'Odila Lago',
    parents: ['line8', 'line9'],
    sex: Sex.FEMALE,
    year: 1929,
  },
  {
    death: '11/01/1988, Campo Claro/SP',
    id: 'olduncle',
    name: 'Silvio Lago',
    parents: ['line8', 'line9'],
    sex: Sex.MALE,
    year: 1921,
  },
  { id: 'oldcousin', name: 'Selma Lago', parents: ['olduncle', null], sex: Sex.FEMALE, year: 1950 },
  {
    death: '08/08/1940, Porto das Conchas/BA',
    id: 'faruncle',
    name: 'Remo Bosque',
    parents: ['line12', 'line13'],
    sex: Sex.MALE,
    year: 1899,
  },
] as const satisfies ReadonlyArray<Relative>;
export const screenPeople: ReadonlyArray<StoredPerson> = [
  places.map((place) => ancestor(place)),
  relatives.map((relative, index) => relativePerson(relative, index)),
].flat();

function ancestor(place: number): StoredPerson {
  const isMan = place % COUPLE_LENGTH === 0;
  const generation = Math.floor(Math.log2(place));
  const birthYear =
    LATEST_BIRTH_YEAR - generation * YEARS_BETWEEN_GENERATIONS - (place % YEAR_VARIETY);
  const city = place < FIRST_ANCESTOR_OF_OLD_WORLD ? cityAt(place) : 'Vila Serena, Portugal';
  const father = place * COUPLE_LENGTH;
  const hasPartner = place > 1 && ancestorPlaces.has(isMan ? place + 1 : place - 1);
  return {
    birth: `${dayText(place, birthYear)}, ${city}`,
    birthProof: place < FIRST_WRITTEN_IN_CHURCH ? Proof.CERTIFICATE : Proof.ORIGINAL,
    id: `line${String(place)}`,
    links: [],
    name: names.get(place) ?? '',
    notes: [],
    origin: { kind: OriginKind.BIRTHPLACE, placeId: originPlaceId(place) },
    parentageProof: Proof.DOCUMENT,
    proof: Proof.CERTIFICATE,
    relationships: hasPartner ? [partnerOf(`line${String(isMan ? place + 1 : place - 1)}`)] : [],
    sex: isMan ? Sex.MALE : Sex.FEMALE,
    ...laterFacts(place, birthYear),
    ...(ancestorPlaces.has(father) && {
      father: `line${String(father)}`,
      mother: `line${String(father + 1)}`,
    }),
    ...ancestorChanges.get(place),
  };
}

function cityAt(index: number): string {
  return cities[index % cities.length] ?? '';
}

function coupleKind([id = '']: ReadonlyArray<string>): RelationshipKind {
  return coupleKinds.get(id) ?? RelationshipKind.SPOUSE;
}

function dayText(seed: number, year: number): string {
  const day = String((seed % DAY_COUNT) + 1).padStart(TWO_DIGITS, '0');
  const month = String((seed % MONTH_COUNT) + 1).padStart(TWO_DIGITS, '0');
  return `${day}/${month}/${String(year)}`;
}

function laterFacts(place: number, birthYear: number): Partial<StoredPerson> {
  const isDeceased = place >= FIRST_DECEASED_PLACE;
  const couplePlace = Math.floor(place / COUPLE_LENGTH);
  return {
    ...(isDeceased && {
      death: `${dayText(place + COUPLE_LENGTH, birthYear + lifeLength(place))}, ${cityAt(place + 1)}`,
      deathProof: Proof.CERTIFICATE,
      isDeceased,
    }),
    ...(place > 1 && {
      marriage: `${dayText(couplePlace, marriageYear(place))}, ${cityAt(couplePlace)}`,
      marriageProof: Proof.CERTIFICATE,
    }),
  };
}

function lifeLength(place: number): number {
  return SHORTEST_LIFE_IN_YEARS + ((place * LIFE_LENGTH_STEP) % LIFE_LENGTH_VARIETY);
}

function marriageYear(place: number): number {
  const generation = Math.floor(Math.log2(place));
  return LATEST_BIRTH_YEAR - generation * YEARS_BETWEEN_GENERATIONS + MARRIAGE_AGE_IN_YEARS;
}

function originPlaceId(place: number): string {
  return place < FIRST_ANCESTOR_OF_OLD_WORLD ? (placeIds[place % placeIds.length] ?? '') : 'serena';
}

function partnerOf(partnerId: string, kind = RelationshipKind.SPOUSE): Relationship {
  return { kind, partnerId };
}

function relativePerson(
  { death, id, name, parents: [father, mother] = [null, null], sex, year }: Relative,
  index: number,
): StoredPerson {
  const couple = couples.find((ids) => ids.includes(id)) ?? [];
  return {
    birth: `${dayText(year % DAY_COUNT, year)}, ${cityAt(index)}`,
    birthProof: Proof.CERTIFICATE,
    id,
    links: [],
    name,
    notes: [],
    parentageProof: Proof.DOCUMENT,
    proof: Proof.CERTIFICATE,
    relationships: couple.flatMap((other) =>
      other === id ? [] : [partnerOf(other, coupleKind(couple))],
    ),
    sex,
    ...(death != null && { death, deathProof: Proof.CERTIFICATE, isDeceased: true }),
    ...(father != null && { father }),
    ...(mother != null && { mother }),
  };
}

function writtenIn(documentId: string, line: number, sentence?: string): Handwriting {
  return {
    documentId,
    inks: [`documents/${documentId}-ink-${String(line)}.webp`],
    ...(sentence != null && { sentence }),
    strip: `documents/${documentId}-strip-${String(line)}.webp`,
  };
}

type Relative = {
  death?: string;
  id: string;
  name: string;
  parents?: readonly [father: string | null, mother: string | null];
  sex: Sex;
  year: number;
};

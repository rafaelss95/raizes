import type { CitedPerson } from '#source/client/family/document-record';
import type { DocumentLine } from '#source/client/family/family-types';
import type { StoredDocument } from '#source/family-file/stored-family';
import { DocumentAccess } from '#source/client/family/document-access';
import { DocumentFactKind, DocumentRole, MistakeKind } from '#source/client/family/document-record';

const LINE_END = 920;
const LINE_GAP_IN_PIXELS = 10;
const LINE_HEIGHT_IN_PIXELS = 60;
const LINE_START = 90;
const TEXT_TOP = 200;
const TWO_DIGITS = 2;
export const SHEET_HEIGHT_IN_PIXELS = 1400;
export const SHEET_WIDTH_IN_PIXELS = 1000;
const lastSheet = { firstLine: 0, lastLine: 1, passage: 1 };
export const screenDocuments = [
  {
    ...paper('doc-01', {
      kind: 'Batismo',
      lines: [
        'Aos dez dias do mez de Janeiro de mil',
        'oitocentos e noventa e nove baptizei',
        '[Nestor|line16] filho legitimo de Saul Lago',
        'e de Odete Penedo desta freguezia',
        'Foram padrinhos Ivo Capim e Quiteria',
        'Salgueiro. O Vigario Bento Alvorada',
      ],
      secondFile: 'doc-32',
      secondLines: ['Declaro mais que o baptizado nasceu em', 'casa de seus avós'],
      title: 'Batismo na igreja de Monte Sereno',
      year: '1899',
    }),
    modernText:
      'Batismo de Nestor, filho legítimo de Saul Lago e Odete Penedo, em Monte Sereno. Os padrinhos foram Ivo Capim e Quitéria Salgueiro.',
    ownerIds: ['line16'],
    record: {
      facts: [
        {
          date: '10/01/1899',
          kind: DocumentFactKind.BAPTISM,
          of: '1',
          place: { name: 'Monte Sereno', placeId: 'sereno' },
          places: [{ firstLine: 0, lastLine: 2, passage: 0 }],
        },
      ],
      people: [
        cited({
          id: '1',
          line: 2,
          name: 'Nestor',
          personId: 'line16',
          role: DocumentRole.BAPTIZED,
        }),
        {
          ...cited({
            id: '2',
            line: 2,
            name: 'Saul Lago',
            personId: 'line32',
            role: DocumentRole.FATHER,
          }),
          of: '1',
        },
        {
          ...cited({
            id: '3',
            line: 3,
            name: 'Odete Penedo',
            personId: 'line33',
            role: DocumentRole.MOTHER,
          }),
          of: '1',
        },
        {
          ...cited({ id: '4', line: 4, name: 'Ivo Capim', role: DocumentRole.GODFATHER }),
          of: '1',
        },
        cited({ id: '5', line: 5, name: 'Bento Alvorada', role: DocumentRole.PRIEST }),
      ],
    },
    summaryLinks: [{ firstLine: 4, lastLine: 5, passage: 0, text: 'Os padrinhos' }],
    todayText: {
      sentences: [
        {
          places: [{ firstLine: 0, lastLine: 3, passage: 0 }],
          text: 'No dia 10 de janeiro de 1899, batizei Nestor, filho legítimo de Saul Lago e de Odete Penedo, desta paróquia.',
        },
        {
          places: [{ firstLine: 4, lastLine: 5, passage: 0 }],
          text: 'Os padrinhos foram Ivo Capim e Quitéria Salgueiro. Assina o padre Bento Alvorada.',
        },
        { places: [lastSheet], text: 'Declaro também que ele nasceu na casa dos avós.' },
      ],
      terms: [{ meaning: 'Área atendida por uma igreja, com o seu padre.', term: 'freguezia' }],
    },
  },
  {
    ...paper('doc-02', {
      kind: 'Casamento',
      lines: [
        'Receberam-se em matrimonio Heitor Lago',
        'de vinte e quatro annos lavrador e',
        'Iracema Pomar de vinte annos',
        'perante as testemunhas que assignaram',
      ],
      title: 'Casamento no cartório de Lagoa Mansa',
      year: '1927',
    }),
    modernText: 'Casamento de Heitor Lago, lavrador, com Iracema Pomar, em Lagoa Mansa.',
    ownerIds: ['line8', 'line9'],
    record: {
      facts: [
        {
          date: '05/05/1927',
          kind: DocumentFactKind.MARRIAGE,
          place: { name: 'Lagoa Mansa', placeId: 'mansa' },
          places: [{ firstLine: 0, lastLine: 2, passage: 0 }],
        },
      ],
      mistakes: [
        {
          kind: MistakeKind.PAPER,
          personIds: ['line8'],
          proof: 'É o que dizem os outros papéis dele.',
          right: 'ferreiro',
          written: 'a profissão dele como "lavrador"',
        },
      ],
      people: [
        {
          ...cited({
            id: '1',
            line: 0,
            name: 'Heitor Lago',
            personId: 'line8',
            role: DocumentRole.GROOM,
          }),
          age: '24 anos',
          occupation: 'lavrador',
        },
        {
          ...cited({
            id: '2',
            line: 2,
            name: 'Iracema Pomar',
            personId: 'line9',
            role: DocumentRole.BRIDE,
          }),
          age: '20 anos',
        },
      ],
    },
  },
  {
    ...paper('doc-03', {
      kind: 'Óbito',
      lines: [
        'Faleceu de velhice Heitor Lago',
        'casado natural de Campo Claro',
        'deixou quatro filhos maiores',
      ],
      title: 'Óbito no cartório de Campo Claro',
      year: '1974',
    }),
    modernText: 'Óbito de Heitor Lago, casado, natural de Campo Claro. Deixou quatro filhos.',
    ownerIds: ['line8'],
  },
  {
    ...paper('doc-29', {
      kind: 'Inventário',
      lines: [
        'Inventario dos bens que ficaram de',
        'Otto Campina viuvo de Noemia',
        'uma casa coberta de telhas',
        'duas vacas e um relogio de parede',
      ],
      secondFile: 'doc-34',
      secondLines: ['Coube a cada herdeiro a quinta parte', 'do que se vendeu em praça'],
      title: 'Inventário na comarca de Monte Sereno',
      year: '1911',
    }),
    modernText:
      'Inventário de Otto Campina. Ficaram uma casa coberta de telhas, duas vacas e um relógio de parede, divididos entre cinco herdeiros.',
    ownerIds: ['line22'],
  },
  {
    ...paper('doc-30', {
      kind: 'Depoimento',
      lines: [
        'Vapor Aurora entrado a quatro',
        'Saul Lago carpinteiro casado',
        'Odete Penedo sua mulher',
      ],
      title: 'Lista do vapor Aurora',
      year: '1890',
    }),
    modernText: 'Chegada de Saul Lago, carpinteiro, e de Odete Penedo, no vapor Aurora.',
    ownerIds: ['line32', 'line33'],
  },
  {
    ...paper('doc-31', {
      kind: 'Nascimento',
      lines: ['Nasceu uma criança do sexo feminino', 'que recebeu o nome de Celina'],
      title: 'Nascimento no cartório de Lagoa Mansa',
      year: '1932',
    }),
    isClue: true,
    modernText: 'Nascimento de Celina, sem o nome dos pais.',
    ownerIds: ['line5'],
  },
  {
    ...paper('doc-90', {
      kind: 'Petição',
      lines: ['Illustrissimo Senhor participo que', 'a estrada do Outeiro ficou prompta'],
      title: 'Carta sobre a estrada do Outeiro',
      year: '1866',
    }),
    modernText: 'Carta que avisa que a estrada ficou pronta. Cita o mestre de obras Davi Pomar.',
    ownerIds: ['line18'],
  },
  {
    ...paper('doc-91', {
      kind: 'Nascimento',
      lines: ['Certidão reservada da família', 'com os dados de quem vive'],
      title: 'Certidão reservada',
      year: '1990',
    }),
    access: DocumentAccess.RESERVED,
    modernText: 'Certidão que só a família vê.',
    ownerIds: ['line1'],
  },
] as const satisfies ReadonlyArray<StoredDocument>;

function cited({ id, line, name, personId, role }: Cited): CitedPerson {
  return {
    id,
    name,
    places: [{ firstLine: line, lastLine: line, passage: 0 }],
    role,
    ...(personId != null && { match: { personId } }),
  };
}

function paper(
  id: string,
  { kind, lines, secondFile = id, secondLines = [], title, year }: Paper,
): PaperParts {
  const pages = [lines, secondLines].filter(({ length }) => length > 0);
  return {
    address: `https://registros.example.test/${id}`,
    id,
    kind,
    location: `Livro ${id.slice(-TWO_DIGITS)}, folha 12`,
    passages: pages.map((texts, sheet) => ({
      box: [LINE_START, TEXT_TOP, LINE_END, TEXT_TOP + texts.length * LINE_HEIGHT_IN_PIXELS],
      lines: texts.map((text, index) => writtenLine(text, index)),
      sheet,
    })),
    people: [],
    sheetAddresses: pages.map(
      (_texts, index) => `https://registros.example.test/${id}/${String(index + 1)}`,
    ),
    sheets: pages.map((_texts, index) => ({
      file: `documents/${index === 0 ? id : secondFile}.webp`,
      height: SHEET_HEIGHT_IN_PIXELS,
      offset: index * SHEET_WIDTH_IN_PIXELS,
      page: [0, 0, SHEET_WIDTH_IN_PIXELS, SHEET_HEIGHT_IN_PIXELS],
      spine: 0,
      width: SHEET_WIDTH_IN_PIXELS,
    })),
    title,
    year,
  };
}

function writtenLine(text: string, index: number): DocumentLine {
  const top = TEXT_TOP + index * LINE_HEIGHT_IN_PIXELS;
  const bottom = top + LINE_HEIGHT_IN_PIXELS - LINE_GAP_IN_PIXELS;
  return { box: [LINE_START, top, bottom, LINE_END, top, bottom], text };
}

type Cited = { id: string; line: number; name: string; personId?: string; role: DocumentRole };

type Paper = {
  kind: string;
  lines: ReadonlyArray<string>;
  secondFile?: string;
  secondLines?: ReadonlyArray<string>;
  title: string;
  year: string;
};

type PaperParts = Omit<StoredDocument, keyof PersonalParts>;

type PersonalParts = Pick<StoredDocument, 'modernText'> & Pick<StoredDocument, 'ownerIds'>;

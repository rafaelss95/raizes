import { MatterKind, MistakeKind } from '#source/client/family/document-record';
import { listedText } from '#source/client/texts/joined-text';

export enum FeastDay {
  ALL_SAINTS = 'all-saints',
  ANNE = 'anne',
  ANTHONY = 'anthony',
  ASCENSION = 'ascension',
  ASSUMPTION = 'assumption',
  CARMEL = 'carmel',
  CHRISTMAS = 'christmas',
  CONCEPTION = 'conception',
  EASTER = 'easter',
  EPIPHANY = 'epiphany',
  JOHN = 'john',
  JOSEPH = 'joseph',
  LUCY = 'lucy',
  MERCY = 'mercy',
  MICHAEL = 'michael',
  PENTECOST = 'pentecost',
  PETER = 'peter',
  PURIFICATION = 'purification',
  ROSARY = 'rosary',
}

const FEMALE_NAME_PATTERN = /a$|^i[sz]abel$/iu;
const OLD_MONTHS_PATTERN = /^mezes$/iu;
const YEARS_END_PATTERN = /(?<=[2-9]|\d{2}) anos$/u;
const feasts = {
  [FeastDay.ALL_SAINTS]: { name: 'dia de Todos os Santos', words: /\bsantos\b/iu },
  [FeastDay.ANNE]: { name: 'dia de Santa Ana', words: /\bann?a\b/iu },
  [FeastDay.ANTHONY]: { name: 'dia de Santo Antônio', words: /\bant[oô]ni[oa]\b/iu },
  [FeastDay.ASCENSION]: {
    name: 'Quinta-feira da Ascensão, a festa católica que lembra a subida de Jesus ao céu',
    note: 'Em Portugal, esse dia também era chamado de "Quinta feira da Hora", como conta o escritor Teófilo Braga.',
    words: /\bda (?:ascen[cçs][aã]o|hora)(?!\p{Letter})/iu,
  },
  [FeastDay.ASSUMPTION]: {
    name: 'dia da Assunção de Nossa Senhora',
    words: /\bda (?:assun[cç][aã]o|gl[oó]ria)(?!\p{Letter})/iu,
  },
  [FeastDay.CARMEL]: { name: 'dia de Nossa Senhora do Carmo', words: /\bdo carmo\b/iu },
  [FeastDay.CHRISTMAS]: { name: 'dia de Natal', words: /\b(?:do natal|natalin[oa])\b/iu },
  [FeastDay.CONCEPTION]: {
    name: 'dia de Nossa Senhora da Conceição',
    words: /\bda concei[cç][aã]o(?!\p{Letter})/iu,
  },
  [FeastDay.EASTER]: { name: 'domingo de Páscoa', words: /\bp[aá]sco(?:a|al)\b/iu },
  [FeastDay.EPIPHANY]: { name: 'dia de Reis', words: /\bdos reis\b/iu },
  [FeastDay.JOHN]: { name: 'dia de São João', words: /^jo[aã]o(?!\p{Letter})/iu },
  [FeastDay.JOSEPH]: { name: 'dia de São José', words: /^jos(?:é|efa)(?!\p{Letter})/iu },
  [FeastDay.LUCY]: { name: 'dia de Santa Luzia', words: /\bluzia\b/iu },
  [FeastDay.MERCY]: { name: 'dia de Nossa Senhora das Mercês', words: /\bdas merc[eê]s\b/iu },
  [FeastDay.MICHAEL]: { name: 'dia de São Miguel', words: /^miguel\b/iu },
  [FeastDay.PENTECOST]: {
    name: 'domingo de Pentecostes, a festa do Espírito Santo',
    words: /\bdo esp[ií]rito santo\b/iu,
  },
  [FeastDay.PETER]: { name: 'dia de São Pedro', words: /^pedro\b/iu },
  [FeastDay.PURIFICATION]: {
    name: 'dia da Purificação de Nossa Senhora',
    words: /\bda purifica[cç][aã]o(?!\p{Letter})/iu,
  },
  [FeastDay.ROSARY]: { name: 'dia de Nossa Senhora do Rosário', words: /\bdo ros[aá]rio\b/iu },
} satisfies Record<FeastDay, FeastText>;
const matterLabels = {
  [MatterKind.ARREST]: 'Prisão',
  [MatterKind.ARREST_ORDER]: 'Ordem de prisão',
  [MatterKind.COMPLAINTS]: 'Queixas',
  [MatterKind.INHERITANCE]: 'Disputa por herança',
  [MatterKind.INQUIRY]: 'Investigação',
  [MatterKind.PRIESTHOOD]: 'Processo para ser padre',
  [MatterKind.RAID]: 'Ataque',
  [MatterKind.SLAVERY]: 'Escravidão',
  [MatterKind.STOPPED_CASE]: 'Processo parado pelo rei',
} satisfies Record<MatterKind, string>;
const mistakeLabels = {
  [MistakeKind.INDEX]: 'Engano no índice',
  [MistakeKind.PAPER]: 'Engano no papel',
  [MistakeKind.PRINT]: 'Engano na cópia impressa',
} satisfies Record<MistakeKind, string>;
const mistakeSources = {
  [MistakeKind.INDEX]: 'O índice do FamilySearch',
  [MistakeKind.PAPER]: 'O papel',
  [MistakeKind.PRINT]: 'A cópia impressa',
} satisfies Record<MistakeKind, string>;
export const recordedTexts = {
  african:
    /^(?:african[oa]|ang+ol+a|bang[ue]+la|bus[as]a?|cabinda|congo|guin[eé]|mina|mo[cç]ambique|na[cçs]+[aã][oõ]|rebolo)$/iu,
  ageThen: (name: string, years: number): string => `${name} tinha cerca de ${years} anos.`,
  ageWord: (word: string): string => word.replace(OLD_MONTHS_PATTERN, 'meses'),
  brazilian: /^cri?oul?[oa]$|^criol+[oa]$/iu,
  children: {
    cited: (years: string, names: string): string =>
      `Os documentos de ${years} citam pelo nome ${names}.`,
    label: 'Maior número de filhos',
    title: (parents: string, count: number): string =>
      `${parents}, ${count} ${count === 1 ? 'filho' : 'filhos'}`,
    warning: 'A conta é pelos nomes escritos, e pode faltar algum filho',
  },
  feast: {
    birth: (names: ReadonlyArray<string>, day: string, feast: string): string =>
      `${names.length === 1 ? 'Nasceu' : 'Nasceram'} em ${day}, ${feast}.`,
    guess: (count: number): string =>
      count === 1 ? 'O nome deve vir daí.' : 'Os nomes devem vir daí.',
    label: (count: number): string =>
      count === 1
        ? 'Nome que combina com o dia do nascimento'
        : 'Nomes que combinam com o dia do nascimento',
    warning: 'A data e a festa são certas, mas nenhum documento da família explica essa escolha',
  },
  feasts: feasts as Readonly<Record<FeastDay, FeastText>>,
  house: {
    another: (name: string): string =>
      `${FEMALE_NAME_PATTERN.test(name) ? 'outra' : 'outro'} ${name}`,
    counted: (counts: ReadonlyArray<YearCount>): string => {
      const [first, ...others] = counts;
      const told = others.map(({ count, year }) => `${count} em ${year}`);
      return first == null
        ? ''
        : listedText([
            `${first.count === 1 ? 'Uma pessoa' : `${first.count} pessoas`} em ${first.year}`,
            ...told,
          ]);
    },
    fromAfrica: (names: string, count: number): string =>
      `${count === 1 ? 'Veio' : 'Vieram'} da África ${names}.`,
    fromBrazil: (names: string, count: number): string =>
      `${count === 1 ? 'Nasceu' : 'Nasceram'} no Brasil ${names}.`,
    fromUnknown: (names: string, count: number): string =>
      `O papel não diz onde ${count === 1 ? 'nasceu' : 'nasceram'} ${names}.`,
    named: (year: string, names: string, count: number): string =>
      count === 1
        ? `Em ${year}, o nome escrito é ${names}.`
        : `Em ${year}, os nomes escritos são ${names}.`,
    start: (year: string, count: number): string =>
      count === 1 ? `Em ${year} aparece uma pessoa.` : `Em ${year} aparecem ${count} pessoas.`,
    unread: 'uma pessoa com o nome difícil de ler',
  },
  life: {
    label: (count: number): string => `Uma vida em ${count} documentos`,
    later: (year: string, age: string, owner: string, kinship: string): string =>
      `Em ${year}, com ${age}, está na casa de ${owner}, ${kinship}.`,
    relation: (isDaughter: boolean, parent: string): string =>
      `${isDaughter ? 'filha' : 'filho'} de ${parent}`,
    start: (age: string, year: string, owner: string): string =>
      `Tinha ${age} em ${year}, na casa de ${owner}.`,
    still: (years: string): string => `Aparece lá também em ${years}.`,
    warning: 'O nome e a idade combinam, mas nenhum documento diz que é a mesma pessoa',
  },
  matterLabels,
  mistakes: {
    age: {
      label: (year: string): string => `Engano na idade, ${year}`,
      text: (told: AgeMistakeText): string =>
        `${told.count === 1 ? 'O papel traz' : 'Os papéis trazem'} "${told.written}". O certo é ${told.years} ${told.years === 1 ? 'ano' : 'anos'}, porque nasceu em ${told.birth}.`,
    },
    labels: mistakeLabels,
    text: (kind: MistakeKind, { proof, right, written }: MistakeText): string =>
      `${mistakeSources[kind]} traz ${written}. O certo é ${right}. ${proof}`,
  },
  priest: {
    childOf: (parents: string): string => `Era filho de ${parents}.`,
    pattern: /^(?:padre|vig)/iu,
    siblingOf: (names: string, years: string): string =>
      `Era irmão de ${names}, que morava na casa dele em ${years}.`,
    title: 'Padre',
    vicar: 'Vigário',
    vicarPattern: /^vig/iu,
  },
  span: (first: string, last: string): string => `${first} a ${last}`,
};

export function agedText(groups: ReadonlyArray<AgedNames>): string {
  const told = groups.map(({ age, names }, index) => {
    const isYears = index > 0 && YEARS_END_PATTERN.test(age);
    const shortAge = isYears ? age.replace(YEARS_END_PATTERN, '') : age;
    return age.length === 0 ? names : `${names}, de ${shortAge}`;
  });
  const last = told.at(-1) ?? '';
  return told.length <= 1 ? last : `${told.slice(0, -1).join(', ')}, e ${last}`;
}

type AgeMistakeText = { birth: string; count: number; written: string; years: number };

export type AgedNames = { age: string; names: string };

export type FeastText = { name: string; note?: string; words: RegExp };

type MistakeText = { proof: string; right: string; written: string };

type YearCount = { count: number; year: string };

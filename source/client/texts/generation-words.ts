import type { ByGender } from '#source/client/family/relatives';
import type { Kinship } from '#source/client/texts/kinship-words';

const FIRST_NUMBERED_DEGREE = 3;
const ancestors = [
  { feminine: 'mãe', masculine: 'pai', plural: 'pais', unknownSex: 'pai/mãe' },
  { feminine: 'avó', masculine: 'avô', plural: 'avós', unknownSex: 'avô/avó' },
  { feminine: 'bisavó', masculine: 'bisavô', plural: 'bisavós', unknownSex: 'bisavô/bisavó' },
  { feminine: 'trisavó', masculine: 'trisavô', plural: 'trisavós', unknownSex: 'trisavô/trisavó' },
  { feminine: 'tetravó', masculine: 'tetravô', plural: 'tetravós', unknownSex: 'tetravô/tetravó' },
  { feminine: 'pentavó', masculine: 'pentavô', plural: 'pentavós', unknownSex: 'pentavô/pentavó' },
  { feminine: 'hexavó', masculine: 'hexavô', plural: 'hexavós', unknownSex: 'hexavô/hexavó' },
  { feminine: 'heptavó', masculine: 'heptavô', plural: 'heptavós', unknownSex: 'heptavô/heptavó' },
  { feminine: 'octavó', masculine: 'octavô', plural: 'octavós', unknownSex: 'octavô/octavó' },
  { feminine: 'eneavó', masculine: 'eneavô', plural: 'eneavós', unknownSex: 'eneavô/eneavó' },
  { feminine: 'decavó', masculine: 'decavô', plural: 'decavós', unknownSex: 'decavô/decavó' },
  {
    feminine: 'undecavó',
    masculine: 'undecavô',
    plural: 'undecavós',
    unknownSex: 'undecavô/undecavó',
  },
  {
    feminine: 'duodecavó',
    masculine: 'duodecavô',
    plural: 'duodecavós',
    unknownSex: 'duodecavô/duodecavó',
  },
  {
    feminine: 'tridecavó',
    masculine: 'tridecavô',
    plural: 'tridecavós',
    unknownSex: 'tridecavô/tridecavó',
  },
  {
    feminine: 'tetradecavó',
    masculine: 'tetradecavô',
    plural: 'tetradecavós',
    unknownSex: 'tetradecavô/tetradecavó',
  },
  {
    feminine: 'pentadecavó',
    masculine: 'pentadecavô',
    plural: 'pentadecavós',
    unknownSex: 'pentadecavô/pentadecavó',
  },
  {
    feminine: 'hexadecavó',
    masculine: 'hexadecavô',
    plural: 'hexadecavós',
    unknownSex: 'hexadecavô/hexadecavó',
  },
  {
    feminine: 'heptadecavó',
    masculine: 'heptadecavô',
    plural: 'heptadecavós',
    unknownSex: 'heptadecavô/heptadecavó',
  },
  {
    feminine: 'octadecavó',
    masculine: 'octadecavô',
    plural: 'octadecavós',
    unknownSex: 'octadecavô/octadecavó',
  },
  {
    feminine: 'eneadecavó',
    masculine: 'eneadecavô',
    plural: 'eneadecavós',
    unknownSex: 'eneadecavô/eneadecavó',
  },
] as const;
const descendants = [
  { feminine: 'filha', masculine: 'filho', plural: 'filhos', unknownSex: 'filho(a)' },
  { feminine: 'neta', masculine: 'neto', plural: 'netos', unknownSex: 'neto(a)' },
  { feminine: 'bisneta', masculine: 'bisneto', plural: 'bisnetos', unknownSex: 'bisneto(a)' },
  { feminine: 'trineta', masculine: 'trineto', plural: 'trinetos', unknownSex: 'trineto(a)' },
  {
    feminine: 'tetraneta',
    masculine: 'tetraneto',
    plural: 'tetranetos',
    unknownSex: 'tetraneto(a)',
  },
  {
    feminine: 'pentaneta',
    masculine: 'pentaneto',
    plural: 'pentanetos',
    unknownSex: 'pentaneto(a)',
  },
  { feminine: 'hexaneta', masculine: 'hexaneto', plural: 'hexanetos', unknownSex: 'hexaneto(a)' },
  {
    feminine: 'heptaneta',
    masculine: 'heptaneto',
    plural: 'heptanetos',
    unknownSex: 'heptaneto(a)',
  },
  { feminine: 'octaneta', masculine: 'octaneto', plural: 'octanetos', unknownSex: 'octaneto(a)' },
  { feminine: 'eneaneta', masculine: 'eneaneto', plural: 'eneanetos', unknownSex: 'eneaneto(a)' },
  { feminine: 'decaneta', masculine: 'decaneto', plural: 'decanetos', unknownSex: 'decaneto(a)' },
  {
    feminine: 'undecaneta',
    masculine: 'undecaneto',
    plural: 'undecanetos',
    unknownSex: 'undecaneto(a)',
  },
  {
    feminine: 'duodecaneta',
    masculine: 'duodecaneto',
    plural: 'duodecanetos',
    unknownSex: 'duodecaneto(a)',
  },
  {
    feminine: 'tridecaneta',
    masculine: 'tridecaneto',
    plural: 'tridecanetos',
    unknownSex: 'tridecaneto(a)',
  },
  {
    feminine: 'tetradecaneta',
    masculine: 'tetradecaneto',
    plural: 'tetradecanetos',
    unknownSex: 'tetradecaneto(a)',
  },
  {
    feminine: 'pentadecaneta',
    masculine: 'pentadecaneto',
    plural: 'pentadecanetos',
    unknownSex: 'pentadecaneto(a)',
  },
  {
    feminine: 'hexadecaneta',
    masculine: 'hexadecaneto',
    plural: 'hexadecanetos',
    unknownSex: 'hexadecaneto(a)',
  },
  {
    feminine: 'heptadecaneta',
    masculine: 'heptadecaneto',
    plural: 'heptadecanetos',
    unknownSex: 'heptadecaneto(a)',
  },
  {
    feminine: 'octadecaneta',
    masculine: 'octadecaneto',
    plural: 'octadecanetos',
    unknownSex: 'octadecaneto(a)',
  },
  {
    feminine: 'eneadecaneta',
    masculine: 'eneadecaneto',
    plural: 'eneadecanetos',
    unknownSex: 'eneadecaneto(a)',
  },
] as const;

export function ancestorWords(level: number): GenerationWords {
  const degree = level - 1;
  const row = ancestors[degree];
  return row == null
    ? withoutNumber({
        feminine: `${degree}ª avó`,
        masculine: `${degree}º avô`,
        plural: `${degree}ºs avós`,
        unknownSex: `${degree}º avô/avó`,
      })
    : numbered(row, degree);
}

export function auntWords(level: number): GenerationWords {
  const words = ancestorWords(level);
  return level === 1
    ? withoutNumber({ feminine: 'tia', masculine: 'tio', plural: 'tios', unknownSex: 'tio/tia' })
    : joined({ feminine: 'tia', masculine: 'tio', plural: 'tios', unknownSex: 'tio' }, words);
}

export function descendantWords(level: number): GenerationWords {
  const degree = level - 1;
  const row = descendants[degree];
  return row == null
    ? withoutNumber({
        feminine: `${degree}ª neta`,
        masculine: `${degree}º neto`,
        plural: `${degree}ºs netos`,
        unknownSex: `${degree}º neto(a)`,
      })
    : numbered(row, degree);
}

export function nephewWords(level: number): GenerationWords {
  const row = {
    feminine: 'sobrinha',
    masculine: 'sobrinho',
    plural: 'sobrinhos',
    unknownSex: 'sobrinho(a)',
  };
  return level === 1 ? withoutNumber(row) : joined(row, descendantWords(level));
}

function joined(beginning: GenerationRow, words: GenerationWords): GenerationWords {
  const plural = `${beginning.plural}-${words.plural.word}`;
  const join = (start: string, kinship: Kinship): Kinship => ({
    ...kinship,
    plural,
    word: `${start}-${kinship.word}`,
  });
  return {
    feminine: join(beginning.feminine, words.feminine),
    masculine: join(beginning.masculine, words.masculine),
    plural: join(beginning.plural, words.plural),
    unknownSex: join(beginning.unknownSex, words.unknownSex),
  };
}

function numbered(row: GenerationRow, distance: number): GenerationWords {
  const { plural } = row;
  const degree = distance < FIRST_NUMBERED_DEGREE ? null : distance;
  return {
    feminine: { degree, ending: 'ª', plural, word: row.feminine },
    masculine: { degree, ending: 'º', plural, word: row.masculine },
    plural: { degree, ending: 'ºs', plural, word: plural },
    unknownSex: { degree, ending: 'º', plural, word: row.unknownSex },
  };
}

function withoutNumber(row: GenerationRow): GenerationWords {
  return numbered(row, 0);
}

type GenerationRow = ByGender<string> & PluralOf<string>;

export type GenerationWords = ByGender<Kinship> & PluralOf<Kinship>;

type PluralOf<T> = { plural: T };

import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';

const { source: DATE } = /(?:\d{2}\/\d{2}\/|[a-zç]+ de )?(\d{4})/u;
const DOUBT_PATTERN = /\b(?:deve|hipótese|pode|provável|provavelmente|talvez)\b/iu;
const SENTENCE_PATTERN = /(?<=[.;])\s+/u;
const INDEX_PATTERN = new RegExp(String.raw`^índice de óbitos? de (\S+).*?${DATE}`, 'iu');
const DIED_PATTERN = new RegExp(String.raw`^(?:faleceu|morreu) em ${DATE}`, 'iu');
const widowPatterns = [
  new RegExp(String.raw`^já era viúv[oa] em ${DATE}`, 'iu'),
  new RegExp(String.raw`^em ${DATE},? (?:já )?era viúv[oa]`, 'iu'),
];
const alivePatterns = [
  new RegExp(String.raw`\bainda (?:estava viv[oa]|vivia) em ${DATE}`, 'iu'),
  new RegExp(String.raw`\bestava viv[oa] em ${DATE}`, 'iu'),
  new RegExp(String.raw`^em ${DATE},? ainda (?:estava viv[oa]|morava)`, 'iu'),
  new RegExp(String.raw`\b(?:faleceu|morreu) depois de ${DATE}`, 'iu'),
  DIED_PATTERN,
  ...widowPatterns,
];
const deadPatterns = [
  new RegExp(String.raw`^antes de ${DATE}`, 'iu'),
  DIED_PATTERN,
  new RegExp(String.raw`\b(?:faleceu|morreu) antes de ${DATE}`, 'iu'),
  new RegExp(String.raw`\bjá (?:era falecid[oa]|tinha falecido) em ${DATE}`, 'iu'),
];
export const limitTexts = {
  aliveIn: (text: string): number | null => yearIn(text, alivePatterns),
  deadBy: (text: string): number | null => yearIn(text, deadPatterns),
  indexedDeath: (text: string, name: string): number | null => {
    const [, indexed, year] = INDEX_PATTERN.exec(text) ?? [];
    return indexed != null && name.startsWith(`${indexed} `) ? numberOrNull(year ?? '') : null;
  },
  sentences: (text: string): ReadonlyArray<string> => text.split(SENTENCE_PATTERN),
  widowedBy: (text: string): number | null => yearIn(text, widowPatterns),
};

function yearIn(text: string, patterns: ReadonlyArray<RegExp>): number | null {
  if (DOUBT_PATTERN.test(text)) {
    return null;
  }
  const [year] = patterns.flatMap((pattern) => pattern.exec(text)?.at(1) ?? []);
  return numberOrNull(year ?? '');
}

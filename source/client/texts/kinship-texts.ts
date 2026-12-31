import type { Kinship } from '#source/client/texts/kinship-words';
import { kinshipInSentence, plainKinship } from '#source/client/texts/kinship-words';

const BRIDGE_PATTERN = / d[aeo] /u;
const RELATIVE = 'parente';
const RELATIVE_BY_MARRIAGE = 'parente por afinidade';
export const kinshipCopy = {
  childInLaw: { feminine: 'nora', masculine: 'genro', unknownSex: 'genro/nora' },
  companion: { feminine: 'companheira', masculine: 'companheiro', unknownSex: 'companheiro(a)' },
  cousin: { feminine: 'prima', masculine: 'primo', unknownSex: 'primo(a)' },
  formerChildInLaw: { feminine: 'ex-nora', masculine: 'ex-genro', unknownSex: 'ex-genro/Ex-nora' },
  formerParentInLaw: { feminine: 'ex-sogra', masculine: 'ex-sogro', unknownSex: 'ex-sogro(a)' },
  formerSiblingInLaw: {
    feminine: 'ex-cunhada',
    masculine: 'ex-cunhado',
    unknownSex: 'ex-cunhado(a)',
  },
  formerSpouse: { feminine: 'ex-esposa', masculine: 'ex-marido', unknownSex: 'ex-cônjuge' },
  halfSibling: { feminine: 'meia-irmã', masculine: 'meio-irmão', unknownSex: 'meio-irmão(ã)' },
  hasBridge: ({ word }: Kinship): boolean => BRIDGE_PATTERN.test(word),
  isNamed: ({ word }: Kinship): boolean => word !== RELATIVE && word !== RELATIVE_BY_MARRIAGE,
  ofPerson: (beginning: Kinship, isOfWoman: boolean, other: Kinship): Kinship =>
    plainKinship(`${kinshipInSentence(beginning)}${ofPersonEnding(isOfWoman, other)}`),
  ofPersonEnding,
  parentInLaw: { feminine: 'sogra', masculine: 'sogro', unknownSex: 'sogro(a)' },
  parentsInLaw: 'sogros',
  relative: RELATIVE,
  relativeByMarriage: RELATIVE_BY_MARRIAGE,
  root: 'base da árvore',
  sibling: { feminine: 'irmã', masculine: 'irmão', unknownSex: 'irmão(ã)' },
  siblingInLaw: { feminine: 'cunhada', masculine: 'cunhado', unknownSex: 'cunhado(a)' },
  spouse: { feminine: 'esposa', masculine: 'marido', unknownSex: 'cônjuge' },
  stepchild: { feminine: 'enteada', masculine: 'enteado', unknownSex: 'enteado(a)' },
  stepparent: { feminine: 'madrasta', masculine: 'padrasto', unknownSex: 'padrasto/madrasta' },
  viewer: 'você',
  withDegree: (label: string, degree: number): string => `${label} de ${degree}º grau`,
  withName: (label: string, isLong: boolean, name: string): string =>
    `${label}${isLong ? ',' : ''} ${name}`,
};

function ofPersonEnding(isOfWoman: boolean, other: Kinship): string {
  return ` ${isOfWoman ? 'da' : 'do'} ${kinshipInSentence(other)}`;
}

import { withoutFamiliarNumber } from '#source/client/texts/generation-words';

const BRIDGE_PATTERN = / d[aeo] /u;
export const kinshipCopy = {
  aunts: [
    { feminine: 'Tia', masculine: 'Tio', neutral: 'Tio/Tia' },
    { feminine: 'Tia-avó', masculine: 'Tio-avô', neutral: 'Tio-avô/Tia-avó' },
    { feminine: 'Tia-bisavó', masculine: 'Tio-bisavô', neutral: 'Tio-bisavô/Tia-bisavó' },
  ],
  childInLaw: { feminine: 'Nora', masculine: 'Genro', neutral: 'Genro/Nora' },
  companion: { feminine: 'Companheira', masculine: 'Companheiro', neutral: 'Companheiro(a)' },
  cousin: { feminine: 'Prima', masculine: 'Primo', neutral: 'Primo(a)' },
  distantAunt: (word: string, degree: number): string => `${word} de ${degree}º grau`,
  formerChildInLaw: { feminine: 'Ex-nora', masculine: 'Ex-genro', neutral: 'Ex-genro/Ex-nora' },
  formerParentInLaw: { feminine: 'Ex-sogra', masculine: 'Ex-sogro', neutral: 'Ex-sogro(a)' },
  formerSiblingInLaw: { feminine: 'Ex-cunhada', masculine: 'Ex-cunhado', neutral: 'Ex-cunhado(a)' },
  formerSpouse: { feminine: 'Ex-esposa', masculine: 'Ex-marido', neutral: 'Ex-cônjuge' },
  halfSibling: { feminine: 'Meia-irmã', masculine: 'Meio-irmão', neutral: 'Meio-irmão(ã)' },
  hasBridge: (label: string): boolean => BRIDGE_PATTERN.test(label),
  nephews: [
    { feminine: 'Sobrinha', masculine: 'Sobrinho', neutral: 'Sobrinho(a)' },
    { feminine: 'Sobrinha-neta', masculine: 'Sobrinho-neto', neutral: 'Sobrinho(a)-neto(a)' },
  ],
  ofPerson: (word: string, isOfWoman: boolean, other: string): string =>
    `${withoutFamiliarNumber(word)} ${isOfWoman ? 'da' : 'do'} ${withoutFamiliarNumber(other).toLowerCase()}`,
  parentInLaw: { feminine: 'Sogra', masculine: 'Sogro', neutral: 'Sogro(a)' },
  relative: 'Parente',
  relativeByMarriage: 'Parente por afinidade',
  root: 'Base da árvore',
  sibling: { feminine: 'Irmã', masculine: 'Irmão', neutral: 'Irmão(ã)' },
  siblingInLaw: { feminine: 'Cunhada', masculine: 'Cunhado', neutral: 'Cunhado(a)' },
  spouse: { feminine: 'Esposa', masculine: 'Marido', neutral: 'Cônjuge' },
  stepchild: { feminine: 'Enteada', masculine: 'Enteado', neutral: 'Enteado(a)' },
  stepparent: { feminine: 'Madrasta', masculine: 'Padrasto', neutral: 'Padrasto/Madrasta' },
  viewer: 'Você',
  withDegree: (label: string, degree: number): string => `${label} de ${degree}º grau`,
  withName: (label: string, isLong: boolean, name: string): string =>
    `${label}${isLong ? ',' : ''} ${name}`,
};

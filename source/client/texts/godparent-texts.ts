import type { Godparent } from '#source/client/family/family-types';

const END_PATTERN = /\.$/u;
export const godparentTexts = {
  and: ' e ',
  couple: 'Casados entre si',
  coupleInText: 'casados entre si',
  godchildren: 'Afilhados',
  godparents: 'Padrinhos',
  hint: 'Se a pessoa está na árvore, escolha na lista. Se não está, escolha "Não está na árvore" e escreva o nome.',
  name: 'Nome',
  nameMissing: 'Escreva o nome do padrinho ou da madrinha.',
  nobody: 'Ninguém',
  outsideTree: 'Não está na árvore',
  probable: 'Provável',
  slot: (index: number): string => `Padrinho ou madrinha ${String(index)}`,
  spouseOf: (name: string): string => `Cônjuge de ${name}.`,
};

export function godparentRemark({ isProbable, note = '', spouse }: Godparent): string {
  return [
    isProbable === true ? `${godparentTexts.probable}.` : '',
    spouse == null ? '' : godparentTexts.spouseOf(spouse),
    note,
  ]
    .filter((text) => text.length > 0)
    .join(' ');
}

export function godparentWithRemark(name: string, godparent: Godparent): string {
  const remark = godparentRemark(godparent).replace(END_PATTERN, '');
  return remark.length === 0 ? name : `${name} (${remark})`;
}

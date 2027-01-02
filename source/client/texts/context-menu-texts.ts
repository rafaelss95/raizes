import { PersonAction } from '#source/client/context-menu/person-action';

const SPACE_DIMENSION_COUNT = 3;
export const contextMenuCopy = { linkCopied: 'Link copiado.' };
const actionTexts = {
  [PersonAction.DESCENDANTS]: (): string => 'Descendentes',
  [PersonAction.DOSSIER]: (): string => 'Baixar dossiê',
  [PersonAction.FAMILY_SHEET]: (): string => 'Folha de família',
  [PersonAction.KINSHIP]: (): string => 'Parentesco',
  [PersonAction.LINK]: (): string => 'Copiar link',
  [PersonAction.PERSON]: (): string => 'Ver ficha',
  [PersonAction.SUGGEST]: (): string => 'Sugerir informação',
  [PersonAction.TREE_3D]: (): string => `Árvore em ${String(SPACE_DIMENSION_COUNT)}D`,
  [PersonAction.VIEW_AS]: viewAsText,
} satisfies Record<PersonAction, (givenName: string) => string>;

export function actionText(action: PersonAction, givenName: string): string {
  return actionTexts[action](givenName);
}

function viewAsText(givenName: string): string {
  return `Ver como ${givenName}`;
}

export function viewingAsText(name: string): string {
  return `Vendo como ${name}.`;
}

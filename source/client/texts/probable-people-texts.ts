const SITE_LANGUAGE = 'pt-BR';
export const probablePeopleTexts = {
  hide: 'Esconder prováveis',
  show: (count: number): string => `Mostrar ${numberText(count)} prováveis`,
  total: (count: number): string => `${numberText(count)} pessoas`,
};

function numberText(count: number): string {
  return count.toLocaleString(SITE_LANGUAGE);
}

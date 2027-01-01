const feminineStates: ReadonlySet<string> = new Set(['Bahia', 'Paraíba']);
const statesWithoutArticle: ReadonlySet<string> = new Set([
  'Alagoas',
  'Goiás',
  'Mato Grosso',
  'Mato Grosso do Sul',
  'Minas Gerais',
  'Pernambuco',
  'Rondônia',
  'Roraima',
  'Santa Catarina',
  'Sergipe',
  'São Paulo',
]);

export function inStateText(state: string): string {
  const article = feminineStates.has(state) ? 'na' : 'no';
  return `${statesWithoutArticle.has(state) ? 'em' : article} ${state}`;
}

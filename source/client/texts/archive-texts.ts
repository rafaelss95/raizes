export enum Certainty {
  CLUE = 'clue',
  SURE = 'sure',
}

export enum PaperGroup {
  BAPTISMS = 'baptisms',
  BIRTHS = 'births',
  DEATHS = 'deaths',
  INHERITANCES = 'inheritances',
  LANDS = 'lands',
  LAWSUITS = 'lawsuits',
  LETTERS = 'letters',
  LISTS = 'lists',
  MARRIAGES = 'marriages',
  OTHERS = 'others',
}

export enum PictureKind {
  INDEXED = 'indexed',
  PICTURED = 'pictured',
}

const PART_PATTERN =
  /, (?<part>(?:folha|imagem|página|parte) \S+(?:, (?:folha|imagem|página|parte) \S+)*)$/u;
const kindTitles = new Map([
  ['Batismo', 'Batismos'],
  ['Casamento', 'Casamentos'],
  ['Inventário', 'Inventários'],
  ['Lista de passageiros', 'Listas de passageiros'],
  ['Nascimento', 'Nascimentos'],
  ['Óbito', 'Óbitos'],
]);
const groupOfKind = new Map([
  ['Auto de criação da vila', PaperGroup.LAWSUITS],
  ['Auto de eleição', PaperGroup.LAWSUITS],
  ['Autos', PaperGroup.LAWSUITS],
  ['Batismo', PaperGroup.BAPTISMS],
  ['Carta de sesmaria', PaperGroup.LANDS],
  ['Carta do governo', PaperGroup.LETTERS],
  ['Carta do rei', PaperGroup.LETTERS],
  ['Casamento', PaperGroup.MARRIAGES],
  ['Certidão', PaperGroup.OTHERS],
  ['Codicilo', PaperGroup.INHERITANCES],
  ['Decisão judicial', PaperGroup.LAWSUITS],
  ['Depoimento', PaperGroup.LAWSUITS],
  ['Documento pessoal', PaperGroup.OTHERS],
  ['Escritura', PaperGroup.LANDS],
  ['Estudo', PaperGroup.OTHERS],
  ['Habilitação de genere', PaperGroup.LAWSUITS],
  ['Inventário', PaperGroup.INHERITANCES],
  ['Lista de eleitores', PaperGroup.LISTS],
  ['Lista de fazendeiros', PaperGroup.LISTS],
  ['Lista de passageiros', PaperGroup.LISTS],
  ['Lista de proprietários', PaperGroup.LISTS],
  ['Lista nominativa', PaperGroup.LISTS],
  ['Livro de família', PaperGroup.OTHERS],
  ['Livro de genealogia', PaperGroup.OTHERS],
  ['Nascimento', PaperGroup.BIRTHS],
  ['Nota de falecimento', PaperGroup.DEATHS],
  ['Petição', PaperGroup.LAWSUITS],
  ['Processo', PaperGroup.LAWSUITS],
  ['Proclamas', PaperGroup.MARRIAGES],
  ['Registro de terras', PaperGroup.LANDS],
  ['Testamento', PaperGroup.INHERITANCES],
  ['Índice de processo', PaperGroup.LAWSUITS],
  ['Óbito', PaperGroup.DEATHS],
]);
export const groupTexts = {
  [PaperGroup.BAPTISMS]: 'Batismos',
  [PaperGroup.BIRTHS]: 'Nascimentos',
  [PaperGroup.DEATHS]: 'Óbitos',
  [PaperGroup.INHERITANCES]: 'Inventários e testamentos',
  [PaperGroup.LANDS]: 'Terras',
  [PaperGroup.LAWSUITS]: 'Processos e petições',
  [PaperGroup.LETTERS]: 'Cartas do governo e do rei',
  [PaperGroup.LISTS]: 'Listas de moradores e outras',
  [PaperGroup.MARRIAGES]: 'Casamentos',
  [PaperGroup.OTHERS]: 'Outros documentos',
} satisfies Record<PaperGroup, string>;
export const archiveTexts = {
  certainties: { [Certainty.CLUE]: 'Pista', [Certainty.SURE]: 'Confirmado' },
  certainty: 'Certeza',
  group: 'Tipo',
  nearest: 'Da sua família mais próxima',
  nothingFound: 'Nada encontrado no acervo. Tente outra palavra ou tire o filtro.',
  nothingYet: 'O acervo ainda está vazio.',
  person: 'Pessoa',
  picture: 'Imagem',
  pictures: { [PictureKind.INDEXED]: 'Sem imagem', [PictureKind.PICTURED]: 'Com imagem' },
  recordNote: 'Sem imagem aqui. Abre no FamilySearch ↗',
  search: 'Buscar no acervo',
};
export const laterKinds: ReadonlySet<string> = new Set([
  'Estudo',
  'Livro de família',
  'Livro de genealogia',
  'Índice de processo',
]);

export function documentCountText(count: number): string {
  return `${String(count)}\u00A0${count === 1 ? 'imagem' : 'imagens'}`;
}

export function nearestPapersText(name: string): string {
  return `Da família mais próxima de ${name}`;
}

export function isKnownKind(kind: string): boolean {
  return groupOfKind.has(kind);
}

export function kindTitle(kind: string): string {
  return kindTitles.get(kind) ?? kind;
}

export function paperGroupOf(kind: string): PaperGroup {
  return groupOfKind.get(kind) ?? PaperGroup.OTHERS;
}

export function titleParts(title: string): TitleParts {
  const part = PART_PATTERN.exec(title)?.groups?.part;
  if (part == null) {
    return { part: null, stem: title };
  }
  const [initial = ''] = part;
  return {
    part: `${initial.toUpperCase()}${part.slice(initial.length)}`,
    stem: title.replace(PART_PATTERN, ''),
  };
}

export function sourceCountText(count: number): string {
  return `${String(count)}\u00A0${count === 1 ? 'item' : 'itens'}`;
}

export type TitleParts = { part: string | null; stem: string };

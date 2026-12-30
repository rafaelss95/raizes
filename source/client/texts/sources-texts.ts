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
export const sourcesTexts = {
  introduction: 'Toque em um documento para ver a página original e ler junto.',
  links: 'Links',
  nothingFound: 'Nenhuma fonte encontrada. Tente outra palavra ou tire o filtro.',
  nothingYet: 'Ainda não há fontes para mostrar.',
  withoutPicture: 'Sem imagem',
};

export function documentCountText(count: number): string {
  return `${String(count)} ${count === 1 ? 'imagem' : 'imagens'}`;
}

export function kindTitle(kind: string): string {
  return kindTitles.get(kind) ?? kind;
}

export function linkStem(title: string): string {
  const [stem = title] = title.split(' · ');
  return stem;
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
  return `${String(count)} ${count === 1 ? 'fonte' : 'fontes'}`;
}

export type TitleParts = { part: string | null; stem: string };

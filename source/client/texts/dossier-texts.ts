const HIDDEN_CHARACTERS_PATTERN = /[\\/:*?"<>|]+/gu;
export const dossierTexts = {
  close: 'Fechar',
  documents: 'Documentos',
  failure: 'Não deu certo agora. Toque para tentar de novo.',
  path: 'O caminho, elo por elo',
  pdf: {
    create: 'Criar PDF',
    detail: 'Ficha, parentescos com a prova de cada um e documentos com transcrição.',
    save: 'Baixar PDF',
    title: 'Dossiê em PDF',
  },
  people: 'Fichas',
  person: 'De quem',
  preparing: 'Preparando…',
  reach: 'O que entra',
  ready: 'Pronto.',
  retry: 'Tentar de novo',
  sewing: 'Fechando o arquivo…',
  title: 'Baixar dossiê',
  withoutDocuments: 'Nenhum documento para baixar.',
  zip: {
    create: 'Criar ZIP',
    detail:
      'As imagens dos documentos, do jeito que estão no acervo, e uma lista com a origem de cada uma.',
    save: 'Baixar ZIP',
    title: 'Imagens em ZIP',
  },
};

export function ancestorsText(name: string): string {
  return `${name} e os antepassados`;
}

export function documentStepText(place: number, count: number): string {
  return `Documento ${String(place)} de ${String(count)}…`;
}

export function dossierCountText(personCount: number, documentCount: number): string {
  const people = countText(personCount, 'pessoa', 'pessoas');
  return `${people}, ${countText(documentCount, 'documento', 'documentos')}`;
}

export function dossierCreatedText(day: string): string {
  return `Criado em ${day}.`;
}

export function dossierFileName(name: string, extension: string): string {
  return `${fileText(dossierTitle(name))}.${extension}`;
}

export function dossierTitle(name: string): string {
  return `Dossiê de ${name}`;
}

export function onlyText(name: string): string {
  return `Só ${name}`;
}

export function pathText(name: string, viewerName: string | null): string {
  return `De ${name} até ${viewerName ?? 'você'}`;
}

export function readyWithMissingText(missingCount: number): string {
  if (missingCount === 0) {
    return dossierTexts.ready;
  }
  const images = missingCount === 1 ? 'imagem não abriu' : 'imagens não abriram';
  return `Pronto, mas ${String(missingCount)} ${images}.`;
}

export function sheetFileName({ count, extension, place, title, year }: SheetFile): string {
  const start = title.includes(year) ? title : `${year} ${title}`;
  const sheet = count > 1 ? `, folha ${String(place)}` : '';
  return `${fileText(`${start}${sheet}`)}.${extension}`;
}

function countText(count: number, singular: string, plural: string): string {
  return `${String(count)} ${count === 1 ? singular : plural}`;
}

function fileText(text: string): string {
  return text.replaceAll(HIDDEN_CHARACTERS_PATTERN, ' ').trim();
}

type SheetFile = { count: number; extension: string; place: number; title: string; year: string };

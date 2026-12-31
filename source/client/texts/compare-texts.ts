export const compareTexts = {
  back: 'Voltar',
  choose: 'Escolher documento',
  chooseHint: 'Toque para escolher um papel e ver os dois juntos.',
  chooseSearch: 'Buscar documento, ano ou pessoa',
  close: 'Fechar',
  closer: 'Aproximar',
  compare: 'Comparar',
  compareWithOther: 'Comparar com outro documento',
  disagreeing: 'Discordam deste papel',
  failure: 'A imagem não abriu. Toque para tentar de novo.',
  farther: 'Afastar',
  nextSheet: 'Próxima folha',
  nothingFound: 'Nenhum documento com esse texto.',
  opening: 'Abrindo a imagem…',
  otherDocuments: 'Outros documentos',
  picture: 'Imagem',
  previousSheet: 'Folha anterior',
  reserved: 'Este documento é reservado e não entra na comparação.',
  samePeople: 'Citam as mesmas pessoas',
  sameSheet: 'Este papel já está do outro lado.',
  says: 'Diz',
  text: 'Texto',
  title: 'Comparar documentos',
  touchLine: 'Toque em uma linha da imagem para ler o que está escrito.',
  views: 'O que mostrar',
  withoutTranscription: 'Este documento ainda não tem transcrição.',
};

export function changeDocumentText(title: string): string {
  return `${title}. Trocar documento`;
}

export function pictureOfText(title: string): string {
  return `Imagem de ${title}`;
}

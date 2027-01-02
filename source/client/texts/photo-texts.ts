export const photoTexts = {
  cancel: 'Cancelar',
  change: 'Trocar foto',
  choose: 'Escolher foto',
  cropHint: 'Arraste para acertar o rosto. Use dois dedos ou a barra para aproximar.',
  cropLabel: 'Posição da foto',
  imagined: 'Imaginado.',
  inviteHint: 'Ela aparece na árvore e na sua ficha.',
  inviteTitle: 'Ponha a sua foto',
  privacy: 'A família e os visitantes veem esta foto.',
  remove: 'Remover foto',
  removed: 'Foto removida.',
  saved: 'Foto salva.',
  saving: 'Salvando...',
  seeSource: 'Ver a fonte',
  send: 'Salvar foto',
  unreadable: 'Não foi possível abrir esta foto. Escolha outra.',
  zoom: 'Aproximar',
};

export function changePhotoText(name: string, hasPhoto: boolean): string {
  return hasPhoto ? `Trocar a foto de ${name}` : `Pôr uma foto de ${name}`;
}

export function removeQuestionText(name: string): string {
  return `Remover a foto de ${name}?`;
}

export function seePhotoText(name: string): string {
  return `Ver a foto de ${name}`;
}

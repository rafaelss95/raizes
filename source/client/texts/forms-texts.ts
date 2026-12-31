export const attachmentCopy = { document: 'PDF', photo: 'Foto', remove: 'Remover' };
export const formCopy = {
  failure: 'Não foi possível enviar agora. Tente novamente em instantes.',
  nameMissing: 'Escreva seu nome.',
  offline: 'Sem conexão. Tente novamente.',
  saving: 'Salvando...',
};
export const hypothesisCopy = {
  detailsMissing: 'Conte os detalhes ou a correção.',
  insideTree: 'Já está na árvore, mas falta ver o documento.',
  optionalDetails: 'Detalhes ou correção (opcional)',
  outsideTree: 'Ainda não sabemos se é verdade, por isso fica fora da árvore.',
  requiredDetails: 'Detalhes ou correção (obrigatório)',
  sent: 'Revisão enviada.',
};
export const senderCopy = {
  lockedName: 'Guardado do seu último envio neste dispositivo. Para mudar, use "Trocar nome".',
  otherPerson: 'Outra pessoa (não estou na árvore)',
};
export const suggestionCopy = {
  generalPerson: 'Novo parente / Família geral',
  messageMissing: 'Escreva o que você quer acrescentar ou corrigir, ou anexe um arquivo.',
  profileRefusal: 'O seu perfil de acesso não permite enviar sugestões.',
  sent: 'Sugestão enviada.',
};

export function attachedFilesText(fileCount: number): string {
  return fileCount === 1 ? 'Arquivo enviado.' : 'Arquivos enviados.';
}

export function kilobytesText(kilobyteCount: number): string {
  return `${String(kilobyteCount)} KB`;
}

export function megabytesText(megabyteCount: number): string {
  return `${megabyteCount.toFixed(1).replace('.', ',')} MB`;
}

export function tooLargeFileText(fileName: string, maximumMegabyteCount: number): string {
  return `"${fileName}" passa de ${String(maximumMegabyteCount)} MB.`;
}

export function tooManyFilesText(fileName: string, maximumFileCount: number): string {
  return `Cabem ${String(maximumFileCount)} arquivos por vez. "${fileName}" ficou de fora.`;
}

export function wrongFileKindText(fileName: string): string {
  return `"${fileName}" não é foto nem PDF.`;
}

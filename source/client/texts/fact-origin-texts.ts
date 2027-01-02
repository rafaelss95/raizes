import { Proof } from '#source/client/family/family-types';

export const factOriginTexts: ReadonlyMap<Proof, string> = new Map([
  [Proof.BOOK, 'segundo livro ou cópia publicada'],
  [Proof.FAMILY, 'informado pela família'],
  [Proof.INDEXED, 'só no índice, sem imagem do registro'],
  [Proof.PROBABLE, 'provável'],
]);

import { EvidenceStrength } from '#source/client/family/evidence-strength';

export const evidenceTexts = {
  explain: 'O que isso quer dizer?',
  intro:
    'Todo parentesco "Provável" ainda precisa de prova. As barras dizem que tipo de indício já temos. Não são uma chance de acerto.',
  levels: {
    [EvidenceStrength.STRONG]: {
      example: 'Falta ver o original.',
      meaning:
        'Um papel da época traz os nomes dos pais, mas só lemos uma cópia publicada ou um resumo.',
      name: 'Forte',
      short: 'indício forte',
    },
    [EvidenceStrength.MEDIUM]: {
      example: 'Por exemplo, um tio chama a pessoa de sobrinha no testamento.',
      meaning: 'Papéis da época apontam para os pais, mas nenhum diz isso com todas as letras.',
      name: 'Médio',
      short: 'indício médio',
    },
    [EvidenceStrength.WEAK]: {
      example: 'Pode ser outra pessoa com o mesmo nome.',
      meaning: 'Só um livro ou a árvore de outra pessoa diz, ou só o nome combina.',
      name: 'Fraco',
      short: 'indício fraco',
    },
  } satisfies Record<EvidenceStrength, EvidenceLevelTexts>,
  weakestParent: 'Quando um dos pais tem indício mais fraco que o outro, vale o mais fraco.',
};

type EvidenceLevelTexts = { example: string; meaning: string; name: string; short: string };

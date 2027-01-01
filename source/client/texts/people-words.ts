import type { GlossaryWord } from '#source/client/texts/glossary-texts';

export const peopleWords = [
  {
    forms: ['administrada', 'administrados', 'administradas'],
    meaning:
      'Indígena posto sob o domínio de um colono paulista. A lei restringia a escravidão de indígenas, mas na prática a pessoa era obrigada a trabalhar e passava de herança.',
    word: 'Administrado',
  },
  {
    forms: ['agregada', 'agregados', 'agregadas'],
    meaning: 'Pessoa que morava na casa ou nas terras de uma família sem ser parente próximo.',
    word: 'Agregado',
  },
  {
    forms: ['carijós'],
    meaning:
      'Nome que os colonos davam aos indígenas guaranis do sul, muitos deles levados à força para trabalhar em São Paulo.',
    word: 'Carijó',
  },
  {
    forms: ['cativa', 'cativos', 'cativas', 'cativeiro', 'captiva', 'captivo'],
    meaning: 'Pessoa sem liberdade, mantida na escravidão.',
    word: 'Cativo',
  },
  {
    forms: [
      'crioula',
      'crioulos',
      'crioulas',
      'creoulo',
      'creoula',
      'creoulos',
      'criola',
      'criolo',
    ],
    meaning:
      'Nos documentos antigos, pessoa negra nascida no Brasil, para diferenciar de quem foi trazido da África.',
    word: 'Crioulo',
  },
  {
    forms: ['de nassão', 'de nasção', 'banguela', 'benguela', 'rebolo', 'rebola'],
    meaning:
      'Nos documentos, pessoa trazida à força da África. Nomes como Angola, Banguela e Rebolo diziam a região ou o porto de onde ela teria vindo, não o nome do seu povo.',
    word: 'De nação',
  },
  {
    forms: [
      'escravizada',
      'escravizados',
      'escravizadas',
      'escravo',
      'escrava',
      'escravos',
      'escravas',
      'escravidão',
      'escravaria',
      'escr.o',
      'escr.a',
      'escr.os',
      'escr.as',
    ],
    meaning:
      'Pessoa privada da liberdade e tratada pela lei como propriedade. Os documentos dizem "escravo". Hoje se prefere "escravizado", porque era uma violência sofrida, não o que a pessoa era.',
    word: 'Escravizado',
  },
  {
    forms: [
      'filho ilegítimo',
      'filha ilegítima',
      'filhos ilegítimos',
      'ilegítimo',
      'ilegítima',
      'ilegítimos',
      'ilegítimas',
    ],
    meaning:
      'Como a lei e a Igreja chamavam quem nascia de pais que não eram casados um com o outro. A lei de hoje não faz essa diferença.',
    word: 'Filho ilegítimo',
  },
  {
    forms: [
      'filha legítima',
      'filhos legítimos',
      'filhas legítimas',
      'legítimo filho',
      'legítima filha',
      'legítimos filhos',
      'legítimas filhas',
      'f.o legítimo',
      'f.a legítima',
      'f.o leg.o',
      'f.a leg.a',
      'f.o legit.o',
      'f.a legit.a',
      'f.o legitt.o',
      'f.a legitt.a',
      'filho leg.o',
      'filha leg.a',
      'filho legit.o',
      'filha legit.a',
    ],
    meaning: 'Filho de pais casados um com o outro.',
    word: 'Filho legítimo',
  },
  {
    forms: [
      'filha natural',
      'filhos naturais',
      'filhas naturais',
      'f.o natural',
      'f.a natural',
      'f.o n.al',
      'f.a n.al',
      'filho n.al',
      'filha n.al',
    ],
    meaning:
      'Filho de pais que não eram casados, mas que poderiam ter se casado, por serem solteiros ou viúvos.',
    word: 'Filho natural',
  },
  {
    forms: ['forra', 'forros', 'forras', 'liberto', 'liberta', 'libertos', 'libertas', 'forro'],
    meaning:
      'Pessoa que saiu da escravidão. Nos papéis paulistas do século dezessete, "forro" também aparece para indígenas, livres na lei, mas obrigados a trabalhar para os colonos.',
    word: 'Forro ou liberto',
  },
  {
    forms: ['gentio', 'gentio desta terra', 'negra da terra', 'negro da terra', 'negros da terra'],
    meaning:
      'Como os colonos chamavam os indígenas. "Gentio" queria dizer não cristão. Muitos viviam obrigados a trabalhar nas fazendas paulistas.',
    word: 'Gentio da terra',
  },
  {
    forms: ['jornaleira', 'jornaleiros'],
    meaning: 'Trabalhador pago por dia. "Jornal" era o pagamento de um dia de trabalho.',
    word: 'Jornaleiro',
  },
  {
    forms: ['lavradora', 'lavradores', 'lavrador.a'],
    meaning: 'Quem trabalha na lavoura, em terra própria ou de outra pessoa.',
    word: 'Lavrador',
  },
  {
    forms: ['licenciados', 'l.do'],
    meaning: 'Título de quem tinha estudado em uma universidade.',
    word: 'Licenciado',
  },
  {
    forms: ['mamelucos', 'mameluca', 'mamaluco', 'mamaluca', 'mamalucos', 'mamelucas'],
    meaning: 'Palavra da época colonial para quem tinha pai europeu e mãe indígena.',
    word: 'Mameluco',
  },
  {
    forms: ['mulata', 'mulatos', 'mulatas'],
    meaning:
      'Como os documentos chamavam filhos de pessoas brancas e negras. Hoje a palavra é considerada ofensiva por muita gente.',
    word: 'Mulato',
  },
  {
    forms: ['parda', 'pardos', 'pardas'],
    meaning:
      'Palavra usada nos registros para pessoas de pele nem branca nem preta, livres ou não. Cada padre ou escrivão usava do seu jeito.',
    word: 'Pardo',
  },
  {
    forms: [
      'peças da terra',
      'peças de serviço',
      'peças escravas',
      'peças forras',
      'pessas',
      'peças',
    ],
    meaning:
      'Nos inventários antigos, modo de contar pessoas obrigadas a trabalhar, indígenas ou africanas, como se fossem coisas.',
    word: 'Peças',
  },
] as const satisfies ReadonlyArray<GlossaryWord>;

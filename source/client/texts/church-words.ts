import type { GlossaryWord } from '#source/client/texts/glossary-texts';

export const churchWords = [
  {
    forms: [],
    meaning: 'Parentesco criado por um casamento, como o de cunhados, sogros e genros.',
    word: 'Afinidade',
  },
  {
    forms: ['assentos', 'ass.to', 'assen.to'],
    meaning: 'Registro escrito em um livro, como o de batismo, o de casamento e o de óbito.',
    word: 'Assento',
  },
  {
    forms: [
      'bênção nupcial',
      'bênçãos',
      'bênçãos matrimoniais',
      'bençoens nupciaes',
      'bençoens',
      'bençoes',
    ],
    meaning: 'Orações que o padre fazia sobre os noivos, em geral logo depois do casamento.',
    word: 'Bênçãos nupciais',
  },
  {
    forms: ['bispados'],
    meaning: 'Território sob o governo de um bispo. Hoje se diz também diocese.',
    word: 'Bispado',
  },
  {
    forms: ['capelão curado', 'capelães', 'capellam'],
    meaning: 'Padre encarregado de uma capela.',
    word: 'Capelão',
  },
  {
    forms: ['coadjutora', 'coadjutores', 'coad.tor', 'coadj.or', 'coadj.'],
    meaning: 'Padre que ajudava o vigário da paróquia.',
    word: 'Coadjutor',
  },
  {
    forms: ['consanguíneo', 'consanguíneos', 'consanguínea'],
    meaning: 'Parentesco de sangue, entre pessoas que têm um antepassado em comum.',
    word: 'Consanguinidade',
  },
  {
    forms: [
      'contraentes',
      'contrahente',
      'contrahentes',
      'contraente',
      'contrahen.tes',
      'contrah.es',
      'contrah.te',
    ],
    meaning: 'Cada um dos noivos, no registro do casamento.',
    word: 'Contraente',
  },
  {
    forms: [
      'denúncia',
      'denunciações',
      'denunciação',
      'denunciaçoens',
      'canônicas denunciações',
      'canônicas denúncias',
    ],
    meaning:
      'Avisos lidos na igreja, antes do casamento, para quem soubesse de um impedimento contar ao padre. O mesmo que proclamas.',
    word: 'Denúncias',
  },
  {
    forms: [
      'dilig.as',
      'deligencias',
      'dilig.cias',
      'delig.as',
      'delig.cias',
      'dilig.a',
      'delig.a',
    ],
    meaning:
      'Providências tomadas para apurar ou cumprir alguma coisa. Antes do casamento, eram as verificações feitas pela Igreja.',
    word: 'Diligências',
  },
  {
    forms: [
      'dispensas',
      'dispensados',
      'dispensado',
      'dispensação',
      'dispença',
      'dispensa de parentesco',
      'dispença de parentesco',
    ],
    meaning:
      'Licença da Igreja para casar mesmo havendo um impedimento, como ser parente do noivo ou da noiva.',
    word: 'Dispensa',
  },
  {
    forms: ['em face da egreja', 'em face de igreja', 'na face da igreja', 'facie ecclesiae'],
    meaning: 'Diante da Igreja, ou seja, com padre, testemunhas e as regras do casamento católico.',
    word: 'Em face da Igreja',
  },
  {
    forms: ['encomendada', 'encomendei', 'encommendado', 'encommendada', 'encomendação'],
    meaning:
      'De quem morreu: recebeu as orações do padre pela sua alma, antes do enterro. De um padre: cuidava da paróquia por um tempo, sem ser o titular.',
    word: 'Encomendado',
  },
  {
    forms: [
      'freguesias',
      'freguez.a',
      'freg.a',
      'fregues.a',
      'freg.ia',
      'freguês',
      'freguesa',
      'fregueses',
      'freguesas',
      'freg.s',
      'freg.es',
    ],
    meaning:
      'Paróquia e também o território dela. Quem morava ali era "freguês" da paróquia. Ainda é o nome de uma divisão do município em Portugal.',
    word: 'Freguesia',
  },
  {
    forms: ['genere', 'de genere', 'autos de genere', 'de genere et moribus'],
    meaning:
      'Investigação da Igreja sobre os pais, os avós e a vida de quem queria ser padre. Por isso ajuda muito a descobrir antepassados.',
    word: 'Habilitação de genere',
  },
  {
    forms: ['mortalha', 'amortalhado', 'amortalhada'],
    meaning:
      'A roupa com que a pessoa era enterrada. Muita gente pedia a de uma ordem religiosa, como a de São Francisco, como sinal de fé.',
    word: 'Hábito',
  },
  {
    forms: [
      'impedimentos',
      'impedim.to',
      'impedim.tos',
      'impedimento canônico',
      'impedimento algum',
      'impedim.o',
    ],
    meaning:
      'Motivo que proibia o casamento, como parentesco próximo ou já ser casado com outra pessoa.',
    word: 'Impedimento',
  },
  {
    forms: [
      'inocentes',
      'innocente',
      'innocentes',
      'innoc.e',
      'innoc.te',
      'párvulo',
      'párvula',
      'párvulos',
    ],
    meaning: 'Criança pequena. Em registros de óbito, avisa que quem morreu era ainda criança.',
    word: 'Inocente ou párvulo',
  },
  {
    forms: [
      'igreja matriz',
      'igrejas matrizes',
      'matrizes',
      'matris',
      'm.triz',
      'm.riz',
      'igreja m.triz',
    ],
    meaning: 'A igreja principal de uma paróquia, onde fica o vigário.',
    word: 'Matriz',
  },
  { forms: ['nubentes'], meaning: 'Cada um dos noivos.', word: 'Nubente' },
  {
    forms: ['palavra de presente', 'palavras de prezente', 'pallavras de prezente'],
    meaning:
      'As palavras com que os noivos se aceitam como marido e mulher naquele momento, diante do padre.',
    word: 'Palavras de presente',
  },
  {
    forms: [
      'paróquias',
      'parochia',
      'paroquial',
      'paroquiais',
      'parochial',
      'parochiaes',
      'par.a',
      'pároco',
      'párocos',
      'paroquiano',
      'paroquianos',
    ],
    meaning:
      'Igreja com padre próprio e o território que ele atende. Era ela que registrava batismos, casamentos e óbitos.',
    word: 'Paróquia',
  },
  {
    forms: ['priores', 'priora'],
    meaning:
      'Em Portugal, o padre responsável por certas paróquias. Também é o chefe de um convento.',
    word: 'Prior',
  },
  {
    forms: ['proclama', 'procl.as'],
    meaning:
      'Avisos do casamento lidos na igreja, em geral em três missas, para quem soubesse de um impedimento contar antes.',
    word: 'Proclamas',
  },
  {
    forms: ['provisões', 'provizão', 'provisam', 'provizam', 'provisões', 'proviz.am'],
    meaning:
      'Papel em que uma autoridade dá uma licença ou um cargo. Nos casamentos, é a licença do bispo ou de quem o representa.',
    word: 'Provisão',
  },
  {
    forms: [
      'óleos santos',
      's.tos oleos',
      's.tos ol.os',
      'santos ol.os',
      'ss oleos',
      'sanctos oleos',
    ],
    meaning: 'Óleos bentos que o padre passa na criança durante o batismo.',
    word: 'Santos óleos',
  },
  {
    forms: ['era ut supra', 'era et supra'],
    meaning: 'Em latim, "como acima". Repete a data que já foi escrita no mesmo texto.',
    word: 'Ut supra',
  },
  {
    forms: [
      'vigários',
      'vig.o',
      'vigr.o',
      'vig.ro',
      'vigar.o',
      'vigário encomendado',
      'vigr.o encomendado',
      'vig.o encomendado',
      'vigário colado',
      'vigário collado',
      'vigário coadjutor',
    ],
    meaning: 'Padre responsável por uma paróquia.',
    word: 'Vigário',
  },
  {
    forms: [
      'vigr.o da vara',
      'vig.o da vara',
      'vigr.os da vara',
      'vigários da vara',
      'vig.ro da vara',
    ],
    meaning: 'Padre que representava o bispo na região e julgava os assuntos da Igreja.',
    word: 'Vigário da vara',
  },
  {
    forms: ['visitadores'],
    meaning: 'Padre enviado pelo bispo para conferir as paróquias e seus livros.',
    word: 'Visitador',
  },
] as const satisfies ReadonlyArray<GlossaryWord>;

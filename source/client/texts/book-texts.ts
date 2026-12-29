export const bookTexts = {
  baptism: 'Batismo',
  born: 'Nasce',
  branches: 'Os ramos mais antigos',
  children: 'Filhos',
  choices: 'O que entra',
  chooseSomething: 'Escolha ao menos uma parte.',
  contents: 'Neste volume',
  creating: 'Criando o livro…',
  death: 'Óbito',
  dies: 'Morre',
  documentNow: 'Em português de hoje',
  documentOriginal: 'No original',
  documents: 'Documentos originais',
  documentsHint: 'Imagem, texto original e português de hoje',
  failure: 'Não deu para criar o livro agora. Tente novamente.',
  fanTitle: 'As gerações em leque',
  finishing: 'Montando o índice e o sumário…',
  generationsTitle: 'As gerações',
  howToRead: 'Como ler este livro',
  index: 'Índice de nomes',
  legend: 'De onde vem cada informação',
  life: 'Linha da vida',
  livingNote:
    'Quem está vivo aparece só com o nome, sem data nem lugar. Notas e documentos que citam alguém vivo ficaram de fora, porque um livro sai da proteção do login.',
  marriage: 'Casamento',
  marries: 'Casa-se',
  notes: 'Notas',
  parents: 'Pais',
  people: 'Fichas das pessoas',
  peopleHint: 'Datas, locais, vida e notas de quem já morreu',
  preparing: 'Preparando o livro…',
  preparingPeople: 'Escrevendo as fichas das pessoas…',
  preparingTree: 'Desenhando a árvore da família…',
  privacy: 'Quem está vivo aparece só com o nome, sem datas.',
  ready: 'O livro está pronto.',
  registry: 'Registro',
  shareFailure: 'Não deu para abrir o compartilhamento aqui. Use "Baixar PDF".',
  sources: 'Fontes',
  spouse: 'Cônjuge',
  tree: 'Árvore e gerações',
  treeHint: 'O desenho da árvore e dos ramos, o leque e a lista de cada geração',
  treeSides: 'De um lado, a família do pai. Do outro, a da mãe.',
};

export function ageText(age: number): string {
  return `${String(age)} ${age === 1 ? 'ano' : 'anos'}`;
}

export function branchTitle(name: string): string {
  return `O ramo de ${name}`;
}

export function childBornText(name: string): string {
  return `Nasce ${name}`;
}

export function bookFileName(name: string): string {
  return `raizes-livro-${name}.pdf`;
}

export function bookIntroduction(personCount: number, sheetCount: number): string {
  return `Este livro reúne o que a família sabe hoje sobre ${String(personCount)} pessoas. ${String(sheetCount)} delas já morreram e podem ter ficha própria. O site Raízes continua sendo atualizado, então uma edição nova pode trazer mais.`;
}

export function bookTitle(name: string): string {
  return `A família de ${name}`;
}

export function continuedText(pageNumber: number): string {
  return `segue na p. ${String(pageNumber)}`;
}

export function createdOnText(day: string): string {
  return `Livro criado em ${day}.`;
}

export function treeTitle(name: string): string {
  return `A árvore de ${name}`;
}

export function writingDocumentText(documentNumber: number, documentCount: number): string {
  return `Preparando o documento ${String(documentNumber)} de ${String(documentCount)}…`;
}

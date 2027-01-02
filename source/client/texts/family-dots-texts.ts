import { countedText } from '@rafaelss95/toolkit/counted-text';

export enum Trade {
  ARMS = 'arms',
  CHURCH = 'church',
  CRAFT = 'craft',
  FARM = 'farm',
  HOME = 'home',
  LAW = 'law',
}

const tradePatterns = new Map([
  [
    Trade.ARMS,
    /\b(?:ajud|alf|cap|coronel|general|militar|porta.estandar|sarg|s\. ?m[oó]r|sold|tenente|ten\.)/iu,
  ],
  [Trade.CHURCH, /\b(?:c[oô]nego|clerigo|clérigo|coadj|frei|padre|vig)/iu],
  [
    Trade.LAW,
    /\b(?:cobrador|contador|corregedor|escriv|guarda.m[oó]r|ju[ií][sz]|meirinho|ouvidor|secret[aá]rio|tabeli|vereador)/iu,
  ],
  [Trade.FARM, /\b(?:agricultor|criador|e[mn]genho|fazendeiro|jornaleir|lavoura|lavrador)/iu],
  [Trade.HOME, /\bdom[eé]stic/iu],
  [
    Trade.CRAFT,
    /\b(?:arquiteto|artista|barbeiro|com+erci|costureira|empregado|engenheiro|func|gr[aá]fico|marceneiro|m[eé]dico|modista|neg[oó]cio|pedreiro|porteiro|sapateiro)/iu,
  ],
]);
export const dotTexts = {
  ahead: 'Continuar',
  back: 'Voltar',
  centuriesNote: 'Cada um está no primeiro século em que aparece.',
  close: 'Fechar',
  everyone: 'Cada ponto é uma pessoa da família. Role a tela e eles se juntam.',
  fatherSide: 'Do lado do pai',
  lives: 'Ver quem viveu junto',
  motherSide: 'Do lado da mãe',
  otherKin: 'Outros laços',
  otherPlaces: 'Outros lugares',
  papers: 'Quem já tem documento',
  papersNote: 'Cada papel novo acende mais um ponto.',
  person: 'Ver a ficha',
  places: 'Onde nasceram',
  placesNote: 'O lugar de nascimento ou, sem ele, o de batismo.',
  sides: 'Dois lados, uma família',
  trades: 'O que faziam',
  tradesNote: 'A profissão ou o posto, como está nos documentos.',
  withPaper: 'Com documento',
  withoutCentury: 'Ainda sem data',
  withoutPaper: 'Ainda sem documento',
  withoutPlace: 'Ainda sem lugar',
  withoutTrade: 'Ainda sem profissão',
};
export const tradeNames = new Map<string, string>([
  [Trade.ARMS, 'Militares'],
  [Trade.CHURCH, 'Igreja'],
  [Trade.CRAFT, 'Ofícios e comércio'],
  [Trade.FARM, 'Lavoura'],
  [Trade.HOME, 'Cuidado da casa'],
  [Trade.LAW, 'Justiça e cartórios'],
]);

export function centuriesTitle(first: string, last: string): string {
  return first === last ? `Tudo no século ${first}` : `Do século ${first} ao ${last}`;
}

export function dotCountText(count: number): string {
  return count.toLocaleString('pt-BR');
}

export function everyoneTitle(count: number): string {
  return countedText(count, 'pessoa', 'pessoas');
}

export function lastNote(count: number): string {
  return `Em dourado, ${countedText(count, 'antepassado direto', 'antepassados diretos')}.`;
}

export function lastTitle(name: string | null): string {
  return name == null ? 'E este é você' : `E aqui está ${name}`;
}

export function sidesNote(name: string | null): string {
  return name == null
    ? 'As cores mostram de que lado cada um é seu parente.'
    : `As cores mostram de que lado cada um é parente de ${name}.`;
}

export function tradeIn(text: string): Trade | null {
  const [trade = null] = [...tradePatterns].find(([, pattern]) => pattern.test(text)) ?? [];
  return trade;
}

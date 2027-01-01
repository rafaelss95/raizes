import { countedText } from '@rafaelss95/toolkit/counted-text';
import { OriginClue } from '#source/client/family/ancestor-origins';
import { LinkLevel } from '#source/client/family/link-level';

const clueTexts = {
  [OriginClue.BAPTISM]: 'O batismo foi neste lugar',
  [OriginClue.BIRTH]: 'Nasceu neste lugar',
  [OriginClue.NONE]: 'Falta saber onde nasceu',
  [OriginClue.RESERVED]: 'Pessoa viva, reservado',
} satisfies Record<Exclude<OriginClue, OriginClue.CHILD>, string>;
const levelTexts = {
  [LinkLevel.DOCUMENT]: 'Conta só parentesco confirmado por documento.',
  [LinkLevel.FAMILY]: 'Conta só parentesco confirmado.',
  [LinkLevel.PROBABLE]: 'Conta também parentesco provável.',
  [LinkLevel.VERY_PROBABLE]: 'Conta também parentesco muito provável.',
} satisfies Record<LinkLevel, string>;
export const ancestorOriginTexts = {
  chart: 'Parte de cada lugar',
  childClue: (childWord: string, name: string): string => `${childWord} ${name} nasceu neste lugar`,
  childWords: { feminine: 'A filha', masculine: 'O filho', unknownSex: 'O filho ou a filha' },
  clue: (clue: Exclude<OriginClue, OriginClue.CHILD>): string => clueTexts[clue],
  countedLevels: (level: LinkLevel): string =>
    `${levelTexts[level]} Para mudar, use os filtros da árvore.`,
  disclaimer:
    'São os lugares mais antigos que os documentos e a família contam, não genética nem etnia. De onde vieram antes, ainda não sabemos.',
  help: (ofGrandparent: string, ofGreatGrandparent: string): ReadonlyArray<string> => [
    'Cada linha de antepassados sobe até a pessoa mais antiga conhecida e conta pelo lugar onde ela nasceu. Sem esse lugar, vale onde nasceu o filho dela.',
    `Cada avó ou avô vale ${ofGrandparent}, cada bisavó ou bisavô vale ${ofGreatGrandparent}, e assim por diante. Quem aparece em duas linhas conta nas duas.`,
    'Se nem o filho tem lugar conhecido, a linha fica em "Ainda não sabemos".',
  ],
  helpLabel: 'como esta conta é feita',
  morePlaces: (count: number): string => `+ ${countedText(count, 'lugar', 'lugares')}`,
  reserved: 'Pessoas vivas, reservado',
  stopHint: 'As linhas param nestas pessoas. De onde a família veio antes, ainda não sabemos.',
  title: (name: string | null): string =>
    name == null ? 'De onde vieram seus antepassados' : `De onde vieram os antepassados de ${name}`,
  unknown: 'Ainda não sabemos',
  unknownHint: 'Nestas linhas, falta saber onde nasceu a pessoa mais antiga e também o filho dela.',
  unknownPart: 'Sem lugar mais exato',
};

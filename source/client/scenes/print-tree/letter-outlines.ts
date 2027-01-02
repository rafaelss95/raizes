import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import letters from '#source/client/scenes/print-tree/letters.json';

const ACCENT_PATTERN = /\p{Mark}/gu;
const COMMAND_PATTERN = /(?<letter>[HLMQVZ])(?<places>[^HLMQVZ]*)/gu;
const NUMBER_PATTERN = /-?\d+/gu;
export const UNITS_PER_EM = 1000;

export enum LetterStyle {
  ITALIC = 'italic',
  REGULAR = 'regular',
}

export enum TextAlign {
  CENTER = 'center',
  LEFT = 'left',
}

const alignShares = { [TextAlign.CENTER]: 0.5, [TextAlign.LEFT]: 0 } satisfies Record<
  TextAlign,
  number
>;
const straightLines: ReadonlyMap<string, (to: number, last: Place) => Place> = new Map([
  ['H', (to: number, [, up]: Place): Place => [to, up]],
  ['V', (to: number, [across]: Place): Place => [across, to]],
]);
const drawings = new Map<string, ReadonlyArray<DrawnCommand>>();
const kernings: Readonly<Record<LetterStyle, ReadonlyMap<string, number>>> = {
  [LetterStyle.ITALIC]: new Map(Object.entries(letters.italic.kerning)),
  [LetterStyle.REGULAR]: new Map(Object.entries(letters.regular.kerning)),
};
const outlines: Readonly<Record<LetterStyle, ReadonlyMap<string, LetterOutline>>> = {
  [LetterStyle.ITALIC]: outlinesOf(letters.italic.glyphs),
  [LetterStyle.REGULAR]: outlinesOf(letters.regular.glyphs),
};

export function curvedText(text: string, style: CurvedStyle): ReadonlyArray<WrittenLetter> {
  const { isReadFromOutside, middle, pointAt, radius, size } = style;
  const width = textWidth(text, style);
  const direction = isReadFromOutside ? 1 : -1;
  return placedLetters(text, style).map(({ advance, commands, start }) => {
    const along = start + advance / 2 - width / 2;
    const angle = middle + (direction * along) / radius;
    const turn = angle + (direction * Math.PI) / 2;
    const { x, y } = pointAt(radius, angle);
    return {
      commands,
      size,
      turn,
      x: x - (advance / 2) * Math.cos(turn),
      y: y - (advance / 2) * Math.sin(turn),
    };
  });
}

export function lettersPath(written: ReadonlyArray<WrittenLetter>): string {
  return written.map((letter) => letterPath(letter)).join('');
}

export function straightText(text: string, style: StraightStyle): ReadonlyArray<WrittenLetter> {
  const { align = TextAlign.CENTER, isUpright = false, size, x, y } = style;
  const first = -textWidth(text, style) * alignShares[align];
  return placedLetters(text, style).map(({ commands, start }) => {
    const along = first + start;
    return isUpright
      ? { commands, size, turn: -Math.PI / 2, x, y: y - along }
      : { commands, size, turn: 0, x: x + along, y };
  });
}

export function textWidth(text: string, style: LetterSize): number {
  const last = placedLetters(text, style).at(-1);
  return last == null ? 0 : last.start + last.advance;
}

function drawnCommands(
  style: LetterStyle,
  character: string,
  outline: string,
): ReadonlyArray<DrawnCommand> {
  const key = `${style} ${character}`;
  const known = drawings.get(key);
  if (known != null) {
    return known;
  }
  let last: Place = [0, 0];
  const commands = [...outline.matchAll(COMMAND_PATTERN)].map(({ groups }): DrawnCommand => {
    const { letter = '', places = '' } = groups ?? {};
    const numbers = (places.match(NUMBER_PATTERN) ?? []).map((text) => numberFrom(text));
    const points = pointsOf(letter, numbers, last);
    last = points.at(-1) ?? last;
    return { letter: straightLines.has(letter) ? 'L' : letter, points };
  });
  drawings.set(key, commands);
  return commands;
}

function knownCharacter(character: string, style: LetterStyle): string | null {
  const plain = character.normalize('NFD').replaceAll(ACCENT_PATTERN, '');
  return [character, plain].find((option) => outlines[style].has(option)) ?? null;
}

function letterPath({ commands, size, turn, x, y }: WrittenLetter): string {
  const cosine = (Math.cos(turn) * size) / UNITS_PER_EM;
  const sine = (Math.sin(turn) * size) / UNITS_PER_EM;
  return commands
    .map(({ letter, points }) => {
      const places = points.flatMap(([across, up]) => [
        (x + across * cosine + up * sine).toFixed(2),
        (y + across * sine - up * cosine).toFixed(2),
      ]);
      return `${letter}${places.join(' ')}`;
    })
    .join('');
}

function outlinesOf(
  glyphs: ReadonlyArray<ReadonlyArray<number | string>>,
): ReadonlyMap<string, LetterOutline> {
  return new Map(
    glyphs.map(([character, advance, outline]) => [
      String(character),
      { advance: numberFrom(String(advance)), outline: String(outline) },
    ]),
  );
}

function placedLetters(
  text: string,
  { size, spacing = 0, style }: LetterSize,
): ReadonlyArray<PlacedLetter> {
  const placed: PlacedLetter[] = [];
  let before = '';
  let start = 0;
  for (const written of text.normalize('NFC')) {
    const character = knownCharacter(written, style);
    const letter = character == null ? null : outlines[style].get(character);
    if (character == null || letter == null) {
      continue;
    }
    const kerning = kernings[style].get(`${before}${character}`) ?? 0;
    const advance = (letter.advance * size) / UNITS_PER_EM;
    start += (kerning * size) / UNITS_PER_EM;
    placed.push({ advance, commands: drawnCommands(style, character, letter.outline), start });
    start += advance + spacing;
    before = character;
  }
  return placed;
}

function pointsOf(
  letter: string,
  numbers: ReadonlyArray<number>,
  last: Place,
): ReadonlyArray<Place> {
  const [first = 0] = numbers;
  const straightTo = straightLines.get(letter);
  return straightTo == null
    ? numbers.flatMap((across, index) =>
        index % 2 === 0 ? [[across, numbers[index + 1] ?? 0] as const] : [],
      )
    : [straightTo(first, last)];
}

type CurvedPlace = {
  isReadFromOutside: boolean;
  middle: number;
  pointAt: (radius: number, angle: number) => PrintPoint;
  radius: number;
};

type CurvedStyle = CurvedPlace & LetterSize;

export type DrawnCommand = { letter: string; points: ReadonlyArray<Place> };

type LetterOutline = { advance: number; outline: string };

export type LetterSize = { size: number; spacing?: number; style: LetterStyle };

type Place = readonly [across: number, up: number];

type PlacedLetter = { advance: number; commands: ReadonlyArray<DrawnCommand>; start: number };

type PrintPoint = { x: number; y: number };

type StraightPlace = { align?: TextAlign; isUpright?: boolean; x: number; y: number };

type StraightStyle = LetterSize & StraightPlace;

export type WrittenLetter = {
  commands: ReadonlyArray<DrawnCommand>;
  size: number;
  turn: number;
  x: number;
  y: number;
};

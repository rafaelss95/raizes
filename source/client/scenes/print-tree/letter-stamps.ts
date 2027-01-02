import type { PDFName, PDFOperator, PDFPage } from '@cantoo/pdf-lib';
import {
  appendQuadraticCurve,
  closePath,
  concatTransformationMatrix,
  drawObject,
  fill,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
} from '@cantoo/pdf-lib';
import type { DrawnCommand, WrittenLetter } from '#source/client/scenes/print-tree/letter-outlines';
import { UNITS_PER_EM } from '#source/client/scenes/print-tree/letter-outlines';
import { greatest, least } from '#source/domain/extremes';

const PRECISION = 1000;

export class LetterStamps {
  readonly #names = new Map<ReadonlyArray<DrawnCommand>, PDFName>();
  readonly #page: PDFPage;

  constructor(page: PDFPage) {
    this.#page = page;
  }

  stamp({ commands, size, turn, x, y }: WrittenLetter, { left, scale, top }: PageFrame): void {
    const across = rounded(Math.cos(turn) * size * scale);
    const down = rounded(Math.sin(turn) * size * scale);
    const place = [rounded(left + x * scale), rounded(top - y * scale)] as const;
    this.#page.pushOperators(
      pushGraphicsState(),
      concatTransformationMatrix(across, -down, down, across, ...place),
      drawObject(this.#nameOf(commands)),
      popGraphicsState(),
    );
  }

  #nameOf(commands: ReadonlyArray<DrawnCommand>): PDFName {
    const name = this.#names.get(commands) ?? this.#store(commands);
    this.#names.set(commands, name);
    return name;
  }

  #store(commands: ReadonlyArray<DrawnCommand>): PDFName {
    const { context } = this.#page.doc;
    const points = commands.flatMap((command) => command.points);
    const places = points.map(([place]) => place);
    const heights = points.map(([, height]) => height);
    const form = context.formXObject([...commands.map((command) => operatorOf(command)), fill()], {
      BBox: [least(places), least(heights), greatest(places), greatest(heights)],
      Matrix: [1 / UNITS_PER_EM, 0, 0, 1 / UNITS_PER_EM, 0, 0],
    });
    return this.#page.node.newXObject('Letter', context.register(form));
  }
}

function operatorOf({ letter, points }: DrawnCommand): PDFOperator {
  const [[x, y] = [0, 0], [endX, endY] = [0, 0]] = points;
  const operators = new Map([
    ['L', (): PDFOperator => lineTo(x, y)],
    ['M', (): PDFOperator => moveTo(x, y)],
    ['Q', (): PDFOperator => appendQuadraticCurve(x, y, endX, endY)],
  ]);
  return operators.get(letter)?.() ?? closePath();
}

function rounded(value: number): number {
  return Math.round(value * PRECISION) / PRECISION;
}

export type PageFrame = { left: number; scale: number; top: number };

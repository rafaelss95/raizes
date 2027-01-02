import type { SapMap } from '#source/client/scenes/book-film/sap-map';
import type { Sheet } from '#source/client/scenes/book-film/sheets';
import { clamp } from '#source/client/motion/easing';
import { MAP_SIDE } from '#source/client/scenes/book-film/sap-map';
import { blankSheet } from '#source/client/scenes/book-film/sheets';

const EDGE_LENGTH = 7;
const SHINE_LENGTH = 26;

export class SapGrowth {
  readonly mask = blankSheet({ height: MAP_SIDE, width: MAP_SIDE });
  readonly shine = blankSheet({ height: MAP_SIDE, width: MAP_SIDE });
  readonly #map: SapMap;
  #shown = -1;

  constructor(map: SapMap) {
    this.#map = map;
  }

  reach(share: number): boolean {
    const moment = Math.round(share * this.#map.last);
    if (moment === this.#shown) {
      return false;
    }
    this.#shown = moment;
    this.#paint(this.mask, (passed) => clamp(passed / EDGE_LENGTH));
    this.#paint(this.shine, (passed) =>
      passed < 0 || passed > SHINE_LENGTH ? 0 : 1 - passed / SHINE_LENGTH,
    );
    return true;
  }

  #paint({ context }: Sheet, strengthAt: (passed: number) => number): void {
    const picture = context.createImageData(MAP_SIDE, MAP_SIDE);
    for (const [index, moment] of this.#map.moments.entries()) {
      picture.data[index * 4 + 3] = strengthAt(this.#shown - moment) * 255;
    }
    context.putImageData(picture, 0, 0);
  }
}

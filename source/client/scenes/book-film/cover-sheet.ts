import type { Sheet } from '#source/client/scenes/book-film/sheets';
import { firstName } from '#source/client/family/names';
import { cssVariable } from '#source/client/page/dom';
import { brandEmblem } from '#source/client/scenes/book-film/brand-tree';
import { CoverFace } from '#source/client/scenes/book-film/cover-face';
import { bookTitleLines } from '#source/client/texts/book-texts';

export function coverSheet(rootId: string, scale: number, ending = 0): Sheet {
  const fontFamily = cssVariable('--font-serif');
  const titleLines = bookTitleLines(firstName(rootId));
  const cover = new CoverFace({ fontFamily, scale, titleLines }, brandEmblem());
  cover.draw(ending);
  return cover.sheet;
}

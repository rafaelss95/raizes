import type { GlossaryPiece } from '#source/client/glossary/glossary-pieces';
import { Store } from '#source/client/app/store';
import { glossaryPieces } from '#source/client/glossary/glossary-pieces';

export class MarkedTexts {
  readonly pieces = new Store<PiecesById>(new Map());
  readonly #texts = new Map<string, string>();

  add(id: string, text: string): void {
    this.#texts.set(id, text);
  }

  mark(): void {
    const ids = [...this.#texts.keys()];
    const marked = glossaryPieces([...this.#texts.values()].map((text) => [text]));
    this.pieces.change(
      new Map(
        ids.flatMap((id, index) => {
          const pieces = marked[index]?.flat() ?? [];
          return pieces.some(({ entry }) => entry != null) ? [[id, pieces] as const] : [];
        }),
      ),
    );
  }
}

type PiecesById = ReadonlyMap<string, ReadonlyArray<GlossaryPiece>>;

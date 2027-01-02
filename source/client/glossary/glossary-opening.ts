import type { GlossaryUse } from '#source/client/glossary/glossary-uses';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { Store } from '#source/client/app/store';
import { glossaryUses } from '#source/client/glossary/glossary-uses';

export const glossaryOpening = new Store<GlossaryOpening>({
  isOverDocument: false,
  openingNumber: 0,
  searchText: null,
  uses: [],
});

export function searchGlossary(searchText: string): void {
  glossaryOpening.change({ ...glossaryOpening.current(), searchText });
}

export function startOpening(): void {
  glossaryOpening.change({
    isOverDocument: openWindows().has(WindowName.DOCUMENT),
    openingNumber: glossaryOpening.current().openingNumber + 1,
    searchText: null,
    uses: glossaryUses(),
  });
}

type GlossaryOpening = {
  isOverDocument: boolean;
  openingNumber: number;
  searchText: string | null;
  uses: ReadonlyArray<GlossaryUse>;
};

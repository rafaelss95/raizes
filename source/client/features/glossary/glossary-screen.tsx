import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { GlossaryUse } from '#source/client/glossary/glossary-uses';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { LetterSection } from '#source/client/design-system/letter-section';
import { CountTone, ResultBar } from '#source/client/design-system/result-bar';
import { SearchField } from '#source/client/design-system/search-field';
import { TermList } from '#source/client/design-system/term-list';
import { WindowHeight, WindowLayer, WindowTop } from '#source/client/design-system/window';
import { documentLabel } from '#source/client/family/document-label';
import { PageWindow } from '#source/client/features/common/page-window';
import { glossaryOpening, searchGlossary } from '#source/client/glossary/glossary-opening';
import { glossarySections, matchingUses } from '#source/client/glossary/glossary-sections';
import {
  glossaryCountText,
  glossaryTexts,
  placesCountText,
  writtenAsText,
} from '#source/client/texts/glossary-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function GlossaryScreen({ onClose, value }: ScreenProps): ReactNode {
  const { isOverDocument, openingNumber, searchText, uses: allUses } = useStore(glossaryOpening);
  const written = searchText ?? '';
  const uses = useMemo(() => matchingUses(allUses, written), [allUses, written]);
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      layer={isOverDocument ? WindowLayer.ABOVE : WindowLayer.USUAL}
      listKey={`${String(openingNumber)} ${written}`}
      title={pageCopy.glossary}
      top={
        <>
          <SearchField label={pageCopy.glossarySearch} onChange={searchGlossary} value={written} />
          <ResultBar clear={null} count={glossaryCountText(uses.length)} tone={CountTone.USUAL} />
        </>
      }
      topLook={WindowTop.TOOLS}
    >
      <Words
        chosenId={searchText == null ? value : ''}
        key={`${String(openingNumber)} ${written}`}
        onLeave={onClose}
        onOpenDocument={isOverDocument ? onClose : null}
        uses={uses}
      />
    </PageWindow>
  );
}

function Words({ chosenId, uses, ...leaving }: WordsProps): ReactNode {
  if (uses.length === 0) {
    return (
      <EmptyState
        hint={glossaryTexts.emptyHint}
        picture={EmptyPicture.LENS}
        title={glossaryTexts.empty}
      />
    );
  }
  return (
    <>
      {glossarySections(uses).map(({ initial, uses: listed }) => (
        <LetterSection key={initial} letter={initial}>
          <TermList.Root>
            {listed.map((use) => (
              <Word
                isChosen={use.entry.id === chosenId}
                key={use.entry.id}
                leaving={leaving}
                use={use}
              />
            ))}
          </TermList.Root>
        </LetterSection>
      ))}
      <TermList.Sources>{glossaryTexts.sources}</TermList.Sources>
    </>
  );
}

function Word({ isChosen, leaving, use }: WordProps): ReactNode {
  const { documents, entry, people, spellings } = use;
  return (
    <TermList.Term
      isChosen={isChosen}
      meaning={entry.meaning}
      name={entry.word}
      note={spellings.length === 0 ? null : writtenAsText(spellings)}
    >
      <TermList.Places label={placesCountText(documents.length, people.length)}>
        {documents.length === 0 ? null : (
          <TermList.Links
            links={documents.map(({ document: { id }, document, written }) => ({
              key: id,
              label: documentLabel(document),
              onPress: (): void => {
                leaving.onOpenDocument?.();
                pageAction('openDocument')(id, { searchText: written });
              },
            }))}
            title={glossaryTexts.documents}
          />
        )}
        {people.length === 0 ? null : (
          <TermList.Links
            links={people.map(({ id, name }) => ({
              key: id,
              label: name,
              onPress: (): void => openPerson(id, leaving.onLeave),
            }))}
            title={glossaryTexts.people}
          />
        )}
      </TermList.Places>
    </TermList.Term>
  );
}

function openPerson(id: string, leave: () => void): void {
  leave();
  closeWindow(WindowName.DOCUMENT);
  pageAction('openPerson')(id);
  pageAction('selectPerson')(id);
}

type Leaving = { onLeave: () => void; onOpenDocument: (() => void) | null };

type ListedWords = { chosenId: string; uses: ReadonlyArray<GlossaryUse> };

type WordProps = { isChosen: boolean; leaving: Leaving; use: GlossaryUse };

type WordsProps = Leaving & ListedWords;

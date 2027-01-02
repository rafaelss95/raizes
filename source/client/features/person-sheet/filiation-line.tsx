import type { ReactNode } from 'react';
import type { Filiation } from '#source/client/family/document-record';
import type { Person, ToldFiliation } from '#source/client/family/family-types';
import { FactSource } from '#source/client/design-system/fact-parts';
import { Box } from '#source/client/design-system/layout';
import { LevelName } from '#source/client/design-system/level-line';
import { filiationState } from '#source/client/family/filiation';
import { groupedBy } from '#source/client/family/grouped';
import { byGender } from '#source/client/family/relatives';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { LinkText } from '#source/client/features/common/source-text';
import { SheetLine, SheetTopic } from '#source/client/features/person-sheet/sheet-line';
import { factSourceLink } from '#source/client/panel/source-links';
import { filiationTexts } from '#source/client/texts/filiation-texts';
import { capitalized } from '#source/client/texts/joined-text';

export function FiliationLine({ person }: FiliationLineProps): ReactNode {
  const { filiations = [], id } = person;
  return filiationState(person) == null ? null : (
    <SheetLine label={filiationTexts.heading} topic={SheetTopic.FILIATION}>
      {[...groupedBy(filiations, (filiation) => filiation.told)].map(([told, papers]) => (
        <ToldWord key={told} papers={papers} personId={id} told={told} />
      ))}
    </SheetLine>
  );
}

function PaperName({ paper: { documentId, paper } }: PaperNameProps): ReactNode {
  const text = capitalized(paper);
  const link = documentId == null ? null : factSourceLink(documentId, text);
  return (
    <FactSource>
      {link == null ? <GlossaryText>{text}</GlossaryText> : <LinkText link={link} />}
    </FactSource>
  );
}

function ToldWord({ papers, personId, told }: ToldWordProps): ReactNode {
  return (
    <Box>
      <LevelName>{capitalized(byGender(personId, filiationTexts.words[told]))}</LevelName>
      {papers.map((paper) => (
        <PaperName key={`${paper.documentId ?? ''} ${paper.paper}`} paper={paper} />
      ))}
    </Box>
  );
}

type FiliationLineProps = { person: Person };

type PaperNameProps = { paper: ToldFiliation };

type ToldWordProps = { papers: ReadonlyArray<ToldFiliation>; personId: string; told: Filiation };

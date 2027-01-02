import type { ReactNode } from 'react';
import type { KinshipPath } from '#source/client/kinship-window/kinship-path';
import type { PairProof } from '#source/client/kinship-window/pair-proof';
import { Answer } from '#source/client/design-system/answer';
import { Box } from '#source/client/design-system/layout';
import { MediaFrame } from '#source/client/design-system/media-card';
import { Section, SectionLook } from '#source/client/design-system/section';
import { Paragraph } from '#source/client/design-system/typography';
import { personOf } from '#source/client/family/family-store';
import { DocumentCard } from '#source/client/features/common/document-card';
import { Parentage } from '#source/client/features/common/parentage';
import { SourceText } from '#source/client/features/common/source-text';
import { WeakLinks } from '#source/client/features/common/weak-links';
import { pairProof } from '#source/client/kinship-window/pair-proof';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export function PairProofSections(props: PairProofSectionsProps): ReactNode {
  const proof = pairProof(props.firstId, props.secondId, props.path);
  const { marriage, parentage } = proof;
  return (
    <Answer.Sections>
      {parentage == null ? null : (
        <Section look={SectionLook.ANSWER} title={confidenceTexts.heading}>
          <Box>
            <Parentage level={parentage.level} person={personOf(parentage.childId)} />
          </Box>
        </Section>
      )}
      <WeakSection proof={proof} />
      {marriage == null ? null : (
        <Section look={SectionLook.ANSWER} title={panelCopy.marriage}>
          <Paragraph>{marriage}</Paragraph>
        </Section>
      )}
      <PaperSection proof={proof} />
    </Answer.Sections>
  );
}

function PaperSection({ proof: { documents, pages } }: ProofProps): ReactNode {
  return (
    <Section look={SectionLook.ANSWER} title={kinshipWindowCopy.sharedDocuments}>
      {documents.length + pages.length === 0 ? (
        <Paragraph>{kinshipWindowCopy.withoutDocument}</Paragraph>
      ) : null}
      {documents.map((familyDocument) => (
        <DocumentCard
          familyDocument={familyDocument}
          frame={MediaFrame.NONE}
          key={familyDocument.id}
        />
      ))}
      {pages.map((source) => (
        <Box key={source}>
          <SourceText source={source} />
        </Box>
      ))}
    </Section>
  );
}

function WeakSection({ proof: { linkCount, weakLinks } }: ProofProps): ReactNode {
  return weakLinks.length === 0 ? null : (
    <Section look={SectionLook.ANSWER} title={kinshipWindowCopy.dashedLine}>
      <Paragraph>{kinshipWindowCopy.weakCount(weakLinks.length, linkCount)}</Paragraph>
      <WeakLinks links={weakLinks} />
    </Section>
  );
}

type PairProofSectionsProps = { firstId: string; path: KinshipPath; secondId: string };

type ProofProps = { proof: PairProof };

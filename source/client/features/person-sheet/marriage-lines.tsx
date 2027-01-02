import type { ReactNode } from 'react';
import type { Marriage } from '#source/client/family/marriages';
import { Box } from '#source/client/design-system/layout';
import { LinkReason } from '#source/client/design-system/link-reason';
import { SmallNote, SmallNoteLook } from '#source/client/design-system/small-note';
import { Text, TextWeight } from '#source/client/design-system/typography';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { PersonChips } from '#source/client/features/common/person-chips';
import { ToldReason } from '#source/client/features/common/told-reason';
import { FactText } from '#source/client/features/person-sheet/fact-text';
import {
  ExplainedLabel,
  SheetLine,
  SheetTopic,
} from '#source/client/features/person-sheet/sheet-line';
import { weddingFact } from '#source/client/panel/marriage-facts';
import { capitalized } from '#source/client/texts/joined-text';
import { labeledText } from '#source/client/texts/labeled-text';
import {
  endLine,
  marriageListTexts,
  withoutChildrenText,
} from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export function MarriageLines({ marriages }: MarriageLinesProps): ReactNode {
  return marriages.map((marriage, index) => (
    <SheetLine key={`${String(index)} ${marriage.label}`} label={marriage.label}>
      <MarriageText marriage={marriage} />
    </SheetLine>
  ));
}

export function UnionNote(): ReactNode {
  return (
    <SmallNote look={SmallNoteLook.UNION}>
      <GlossaryText>{panelCopy.partnershipNote}</GlossaryText>
    </SmallNote>
  );
}

function MarriageChildren({
  marriage: { childIds, isChildless, otherChildren },
}: MarriageTextProps): ReactNode {
  const { children, otherChildren: othersLabel } = marriageListTexts;
  const others = otherChildren.join('; ');
  if (childIds.length === 0) {
    const text = others.length === 0 ? withoutChildrenText(isChildless) : others;
    return <ToldReason>{labeledText(children, text)}</ToldReason>;
  }
  return (
    <>
      <LinkReason>
        <ExplainedLabel label={children} topic={SheetTopic.CHILDREN} />
      </LinkReason>
      <PersonChips ids={childIds} />
      {others.length === 0 ? null : <ToldReason>{labeledText(othersLabel, others)}</ToldReason>}
    </>
  );
}

function MarriagePartner({
  marriage: { isUnion, name, partnerId, partnerWord },
}: MarriageTextProps): ReactNode {
  if (partnerId == null) {
    return (
      <Box>
        <Text weight={TextWeight.BOLD}>
          <GlossaryText>{name}</GlossaryText>
        </Text>
      </Box>
    );
  }
  return (
    <>
      <PersonChips ids={[partnerId]} />
      {partnerWord == null ? null : <ToldReason>{capitalized(partnerWord)}</ToldReason>}
      {isUnion ? <UnionNote /> : null}
    </>
  );
}

function MarriageText({ marriage }: MarriageTextProps): ReactNode {
  const { end, note } = marriage;
  return (
    <>
      <MarriagePartner marriage={marriage} />
      <Box>
        <FactText value={weddingFact(marriage).value} />
      </Box>
      {end == null || end === marriageListTexts.unknownEnd ? null : (
        <ToldReason>{endLine(end)}</ToldReason>
      )}
      <MarriageChildren marriage={marriage} />
      {note == null ? null : <ToldReason>{note}</ToldReason>}
    </>
  );
}

type MarriageLinesProps = { marriages: ReadonlyArray<Marriage> };

type MarriageTextProps = { marriage: Marriage };

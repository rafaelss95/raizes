import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { SmallNote, SmallNoteLook } from '#source/client/design-system/small-note';
import { isHalfSibling } from '#source/client/family/blood-kinship';
import { partnerGroups } from '#source/client/family/partner-groups';
import { twinIds, twinWord } from '#source/client/family/twins';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { PersonChips } from '#source/client/features/common/person-chips';
import { UnionNote } from '#source/client/features/person-sheet/marriage-lines';
import { SheetLine, SheetTopic } from '#source/client/features/person-sheet/sheet-line';
import {
  partnersOf,
  relativeWord,
  siblingIds,
  untoldSiblingsText,
} from '#source/client/panel/shown-relatives';
import { capitalized } from '#source/client/texts/joined-text';
import { panelCopy } from '#source/client/texts/panel-texts';
import { twinTexts } from '#source/client/texts/twin-texts';

export function ChildrenLine({ ids }: RelativeIdsProps): ReactNode {
  return ids.length === 0 ? null : (
    <SheetLine
      label={relativeWord(ids, panelCopy.sonWords, panelCopy.daughterWords)}
      topic={SheetTopic.CHILDREN}
    >
      <PersonChips ids={ids} />
    </SheetLine>
  );
}

export function KnownParentLines({ person: { father, mother } }: RelativeLinesProps): ReactNode {
  return (
    <>
      {father == null ? null : <ChipsLine ids={[father]} label={panelCopy.father} />}
      {mother == null ? null : <ChipsLine ids={[mother]} label={panelCopy.mother} />}
    </>
  );
}

export function ParentLines({
  person: { father, isMotherUndisclosed, mother },
}: RelativeLinesProps): ReactNode {
  const missingMother =
    isMotherUndisclosed === true ? panelCopy.undisclosedMother : panelCopy.unidentifiedMother;
  return (
    <>
      <ParentLine id={father} label={panelCopy.father} missing={panelCopy.unidentifiedFather} />
      <ParentLine id={mother} label={panelCopy.mother} missing={missingMother} />
    </>
  );
}

export function PartnerLines({ person }: RelativeLinesProps): ReactNode {
  const { id } = person;
  const { companions, current, former } = partnersOf(person);
  const spouses = [current, former].flatMap((ids) => partnerGroups(id, ids));
  return (
    <>
      {spouses.map(({ ids, label }) => (
        <ChipsLine ids={ids} key={ids.join(' ')} label={label} />
      ))}
      {partnerGroups(id, companions).map(({ ids, label }) => (
        <SheetLine key={ids.join(' ')} label={label}>
          <PersonChips ids={ids} />
          <UnionNote />
        </SheetLine>
      ))}
    </>
  );
}

export function SiblingLines({ person }: RelativeLinesProps): ReactNode {
  const { halfSiblingWords, halfSisterWords, siblingWords, sisterWords } = panelCopy;
  const ids = siblingIds(person.id);
  const halfIds = ids.filter((sibling) => isHalfSibling(person.id, sibling));
  const wholeIds = ids.filter((sibling) => !isHalfSibling(person.id, sibling));
  const untold = untoldSiblingsText(person, ids);
  return (
    <>
      {wholeIds.length === 0 ? null : (
        <ChipsLine ids={wholeIds} label={relativeWord(wholeIds, siblingWords, sisterWords)} />
      )}
      {halfIds.length === 0 ? null : (
        <ChipsLine ids={halfIds} label={relativeWord(halfIds, halfSiblingWords, halfSisterWords)} />
      )}
      {untold == null ? null : (
        <SheetLine label="">
          <SmallNote look={SmallNoteLook.UNION}>
            <GlossaryText>{untold}</GlossaryText>
          </SmallNote>
        </SheetLine>
      )}
    </>
  );
}

export function TwinLine({ person: { id } }: RelativeLinesProps): ReactNode {
  const word = twinWord(id);
  return word == null ? null : (
    <ChipsLine ids={twinIds(id)} label={capitalized(twinTexts.twinOf(word))} />
  );
}

function ChipsLine({ ids, label }: ChipsLineProps): ReactNode {
  return (
    <SheetLine label={label}>
      <PersonChips ids={ids} />
    </SheetLine>
  );
}

function ParentLine({ id, label, missing }: ParentLineProps): ReactNode {
  return (
    <SheetLine label={label}>
      {id == null ? <GlossaryText>{missing}</GlossaryText> : <PersonChips ids={[id]} />}
    </SheetLine>
  );
}

type ChipsLineProps = { ids: ReadonlyArray<string>; label: string };

type ParentLineProps = { id: string | undefined; label: string; missing: string };

type RelativeIdsProps = { ids: ReadonlyArray<string> };

type RelativeLinesProps = { person: Person };

import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { LinkLevel } from '#source/client/family/link-level';
import type { Doubt } from '#source/client/texts/confidence-texts';
import { LinkReason } from '#source/client/design-system/link-reason';
import { linkDoubt, parentsNote } from '#source/client/family/link-doubt';
import { parentageWords } from '#source/client/family/parentage-words';
import { ExplainedLevel } from '#source/client/features/common/level-guide';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export function Parentage({ level, person }: ParentageProps): ReactNode {
  const doubt = linkDoubt(person);
  const note = parentsNote(person);
  return (
    <>
      {parentageWords(person, level).map(({ level: own, words }) => (
        <ExplainedLevel key={words} level={own} personId={person.id} words={words} />
      ))}
      {doubt == null ? null : <DoubtReasons doubt={doubt} />}
      {doubt == null && note != null ? <LinkReason>{note}</LinkReason> : null}
    </>
  );
}

function DoubtReasons({ doubt: { missing, reason } }: DoubtReasonsProps): ReactNode {
  return (
    <>
      <LinkReason label={confidenceTexts.why}>{reason}</LinkReason>
      {missing.length === 0 ? null : (
        <LinkReason label={confidenceTexts.missing}>{missing}</LinkReason>
      )}
    </>
  );
}

type DoubtReasonsProps = { doubt: Doubt };

type ParentageProps = { level: LinkLevel; person: Person };

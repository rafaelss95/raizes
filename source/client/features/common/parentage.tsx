import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { LinkLevel } from '#source/client/family/link-level';
import type { Doubt } from '#source/client/texts/confidence-texts';
import { linkDoubt, parentsNote } from '#source/client/family/link-doubt';
import { parentageWords } from '#source/client/family/parentage-words';
import { ExplainedLevel } from '#source/client/features/common/level-guide';
import { ToldReason } from '#source/client/features/common/told-reason';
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
      {doubt == null && note != null ? <ToldReason>{note}</ToldReason> : null}
    </>
  );
}

export function DoubtReasons({ doubt: { missing, reason } }: DoubtReasonsProps): ReactNode {
  return (
    <>
      <ToldReason label={confidenceTexts.why}>{reason}</ToldReason>
      {missing.length === 0 ? null : (
        <ToldReason label={confidenceTexts.missing}>{missing}</ToldReason>
      )}
    </>
  );
}

type DoubtReasonsProps = { doubt: Doubt };

type ParentageProps = { level: LinkLevel; person: Person };

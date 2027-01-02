import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { HelpNote } from '#source/client/design-system/help-note';
import { LineDash, ToldLevel } from '#source/client/design-system/level-line';
import { LevelList } from '#source/client/design-system/level-list';
import { findPerson } from '#source/client/family/family-store';
import { LinkLevel } from '#source/client/family/link-level';
import { firmestFirst } from '#source/client/family/path-level';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { levelReason, toldLevel } from '#source/client/levels/level-reason';
import { shownLevelChanges } from '#source/client/levels/shown-level-changes';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { levelTexts } from '#source/client/texts/level-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const dashes = {
  [LinkLevel.DOCUMENT]: LineDash.NONE,
  [LinkLevel.FAMILY]: LineDash.NONE,
  [LinkLevel.PROBABLE]: LineDash.SHORT,
  [LinkLevel.VERY_PROBABLE]: LineDash.LONG,
} satisfies Record<LinkLevel, LineDash>;

export function ExplainedLevel({ level, personId, words }: ExplainedLevelProps): ReactNode {
  return (
    <ToldLevel dash={dashes[level]} name={<GlossaryText>{words}</GlossaryText>}>
      <HelpNote.Button label={panelCopy.helpWith(words)} mark={panelCopy.questionMark}>
        <LevelGuide personId={personId} />
      </HelpNote.Button>
    </ToldLevel>
  );
}

export function LevelMeanings({ person }: LevelMeaningsProps): ReactNode {
  const told = person == null ? null : toldLevel(person);
  return (
    <>
      <LevelList.Text>{levelTexts.intro}</LevelList.Text>
      <LevelList.Root>
        {firmestFirst.map((level) => (
          <LevelList.Item
            dash={dashes[level]}
            isChosen={level === told}
            key={level}
            meaning={levelTexts.meanings[level]}
            name={confidenceTexts.levels[level]}
          >
            {person == null || level !== told ? null : <ToldReason person={person} />}
          </LevelList.Item>
        ))}
      </LevelList.Root>
      <LevelList.Text>{levelTexts.weakest}</LevelList.Text>
    </>
  );
}

function LevelGuide({ personId }: LevelGuideProps): ReactNode {
  return (
    <>
      <LevelMeanings person={findPerson(personId) ?? null} />
      {shownLevelChanges().length === 0 ? null : (
        <HelpNote.Action onPress={() => pageAction('openLevelChanges')()}>
          {levelMoveTexts.see}
        </HelpNote.Action>
      )}
    </>
  );
}

function ToldReason({ person }: ToldLevelReasonProps): ReactNode {
  const { text, title } = levelReason(person);
  return <LevelList.Reason text={text} title={title} />;
}

type ExplainedLevelProps = { level: LinkLevel; personId: string; words: string };

type LevelGuideProps = { personId: string };

type LevelMeaningsProps = { person: Person | null };

type ToldLevelReasonProps = { person: Person };

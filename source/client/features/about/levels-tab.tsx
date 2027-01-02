import type { ReactNode } from 'react';
import type { TableLevel } from '#source/client/texts/level-texts';
import { PairTable } from '#source/client/design-system/data-table';
import { Space, Stack } from '#source/client/design-system/layout';
import { LevelLine, LineDash } from '#source/client/design-system/level-line';
import { List, ListLook } from '#source/client/design-system/list';
import { NoteCard, NoteCards } from '#source/client/design-system/note-card';
import { TitledSection } from '#source/client/design-system/titled-section';
import { Text, TextWeight } from '#source/client/design-system/typography';
import { LinkLevel } from '#source/client/family/link-level';
import { aboutTexts } from '#source/client/texts/about-texts';
import { levelTexts } from '#source/client/texts/level-texts';

const dashes = {
  [LinkLevel.DOCUMENT]: LineDash.NONE,
  [LinkLevel.PROBABLE]: LineDash.SHORT,
  [LinkLevel.VERY_PROBABLE]: LineDash.LONG,
} satisfies Record<TableLevel, LineDash>;
const levels = [LinkLevel.DOCUMENT, LinkLevel.VERY_PROBABLE, LinkLevel.PROBABLE] as const;
const rows = [
  ...levels.map((level) => ({
    key: level,
    text: <LevelMeaning level={level} />,
    title: <LevelSign level={level} />,
  })),
  { key: aboutTexts.outOfTree, text: aboutTexts.outOfTreeReason, title: aboutTexts.outOfTree },
];

export function LevelsTab(): ReactNode {
  return (
    <>
      <NoteCards.Introduction>{aboutTexts.introduction}</NoteCards.Introduction>
      <TitledSection title={aboutTexts.levelsTitle}>
        <PairTable
          columns={aboutTexts.certaintyColumns}
          label={aboutTexts.levelsTitle}
          rows={rows}
        />
      </TitledSection>
      <TitledSection title={aboutTexts.questionsTitle}>
        <NoteCards.Root>
          {aboutTexts.questions.map(({ answer, question }) => (
            <NoteCard
              key={question}
              label=""
              links={[]}
              text={answer}
              title={question}
              warnings={[]}
            />
          ))}
        </NoteCards.Root>
      </TitledSection>
    </>
  );
}

function LevelMeaning({ level }: LevelSignProps): ReactNode {
  return (
    <Stack gap={Space.SMALL}>
      <Text weight={TextWeight.SEMIBOLD}>{levelTexts.certainty[level]}</Text>
      <List.Root look={ListLook.BULLETED}>
        {levelTexts.evidences[level].map((evidence) => (
          <List.Item key={evidence}>{evidence}</List.Item>
        ))}
      </List.Root>
    </Stack>
  );
}

function LevelSign({ level }: LevelSignProps): ReactNode {
  return (
    <Stack gap={Space.TIGHT}>
      <LevelLine dash={dashes[level]} />
      {levelTexts.names[level]}
    </Stack>
  );
}

type LevelSignProps = { level: TableLevel };

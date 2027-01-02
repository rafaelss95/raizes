import type { ReactNode } from 'react';
import { useState } from 'react';
import { isViewerLinked } from '#source/client/app/start-person';
import { useFamily } from '#source/client/app/use-page-state';
import { currentViewerId } from '#source/client/app/viewer';
import { useWindowFocus } from '#source/client/design-system/focus';
import { FormLines, NameChanger } from '#source/client/design-system/inline-form';
import { Leading, Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { WindowWidth } from '#source/client/design-system/window';
import { WindowLook } from '#source/client/design-system/window-shell';
import { findPerson, isGuest } from '#source/client/family/family-store';
import { PageWindow } from '#source/client/features/common/page-window';
import { StartPeople } from '#source/client/features/start-picker/start-people';
import { pageCopy } from '#source/client/texts/page-texts';
import { startPickerCopy, viewerText } from '#source/client/texts/windows-texts';
import { StartQuestion } from '#source/client/windows/start-choice';

const questionTexts = {
  [StartQuestion.VIEWER]: startPickerCopy.whoAreYou,
  [StartQuestion.VIEWPOINT]: startPickerCopy.changePerson,
} satisfies Record<StartQuestion, string>;

export function StartScreen(): ReactNode {
  useFamily();
  const [question, setQuestion] = useState(firstQuestion);
  return (
    <PageWindow look={WindowLook.PLAIN} title={pageCopy.viewAs} width={WindowWidth.SLIM}>
      <Explanation>{questionTexts[question]}</Explanation>
      {question === StartQuestion.VIEWER || isGuest() ? null : (
        <KnownViewer onCorrect={() => setQuestion(StartQuestion.VIEWER)} />
      )}
      <StartPeople key={question} question={question} />
    </PageWindow>
  );
}

function Explanation({ children }: ExplanationProps): ReactNode {
  return (
    <Paragraph leading={Leading.READING} size={TextSize.SIZE_14} tone={TextTone.SOFT}>
      {children}
    </Paragraph>
  );
}

function KnownViewer({ onCorrect }: KnownViewerProps): ReactNode {
  const focusWindow = useWindowFocus();
  const viewer = findPerson(currentViewerId());
  return (
    <FormLines>
      <Explanation>{viewerText(viewer?.name ?? '')}</Explanation>
      {isViewerLinked() ? null : (
        <NameChanger
          onPress={() => {
            focusWindow();
            onCorrect();
          }}
        >
          {pageCopy.wrongViewer}
        </NameChanger>
      )}
    </FormLines>
  );
}

function firstQuestion(): StartQuestion {
  return isGuest() || currentViewerId() != null ? StartQuestion.VIEWPOINT : StartQuestion.VIEWER;
}

type ExplanationProps = { children: string };

type KnownViewerProps = { onCorrect: () => void };

import type { ReactNode } from 'react';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { useStore } from '#source/client/app/use-store';
import { Button, ButtonLook, ButtonRow, ButtonSize } from '#source/client/design-system/button';
import { FloatingCard } from '#source/client/design-system/floating-card';
import { MotionScope } from '#source/client/design-system/motion-scope';
import {
  Leading,
  Paragraph,
  Text,
  TextFace,
  TextSize,
  TextTone,
} from '#source/client/design-system/typography';
import { RecollectionFaces } from '#source/client/features/recollections/recollection-faces';
import {
  answererId,
  postpone,
  recollectionStore,
} from '#source/client/recollections/recollection-flow';
import { questionFor } from '#source/client/recollections/recollection-words';
import { recollectionTexts } from '#source/client/texts/recollection-texts';

export function RecollectionCard(): ReactNode {
  const { isOffered, question } = useStore(recollectionStore);
  const viewerId = answererId();
  return (
    <MotionScope>
      {isOffered && question != null && viewerId != null ? (
        <FloatingCard
          foot={<CardFoot />}
          key="card"
          label={recollectionTexts.title}
          picture={<RecollectionFaces recollection={question} />}
        >
          <Text size={TextSize.SIZE_14} tone={TextTone.SOFT}>
            {recollectionTexts.title}
          </Text>
          <Paragraph face={TextFace.STORY} leading={Leading.SNUG} size={TextSize.SIZE_19}>
            {questionFor(viewerId, question)}
          </Paragraph>
        </FloatingCard>
      ) : null}
    </MotionScope>
  );
}

function CardFoot(): ReactNode {
  return (
    <ButtonRow>
      <Button onPress={postpone} size={ButtonSize.LARGE}>
        {recollectionTexts.later}
      </Button>
      <Button
        look={ButtonLook.PRIMARY}
        onPress={() => showWindow(WindowName.RECOLLECTION, '')}
        size={ButtonSize.LARGE}
      >
        {recollectionTexts.answer}
      </Button>
    </ButtonRow>
  );
}

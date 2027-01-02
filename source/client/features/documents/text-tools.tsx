import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { TextPart } from '#source/client/family/document-text';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { ReadingSession } from '#source/client/scenes/documents/reading-session';
import type { ReadingView } from '#source/client/scenes/documents/reading-view';
import { loadRole } from '#source/client/access/access-client';
import { ignoreFailure } from '#source/client/controls/elements';
import { ReaderText } from '#source/client/design-system/reader-text';
import { SceneIconButton, SceneIconButtonLook } from '#source/client/design-system/scene-button';
import { SceneShape } from '#source/client/design-system/scene-icon';
import { isGuest } from '#source/client/family/family-store';
import { voiceShape } from '#source/client/features/documents/voice-shape';
import { correctRight, CorrectRight } from '#source/client/scenes/documents/correct-right';
import { VoiceState } from '#source/client/scenes/documents/reading-voice';
import { correctText } from '#source/client/texts/documents-texts';
import { voiceToolText } from '#source/client/texts/voice-texts';

export function TextTools({ part, right, session, view }: TextToolsProps): ReactNode {
  const { part: spokenPart, state: voiceState } = view.spoken;
  const state = part === spokenPart ? voiceState : VoiceState.SILENT;
  const canCorrect = right !== CorrectRight.NONE;
  return (
    <ReaderText.Tools>
      <SceneIconButton
        label={voiceToolText(state, part)}
        look={SceneIconButtonLook.TEXT_TOOL}
        onPress={() => session.listen(part)}
        part="listen-text"
        shape={voiceShape(state)}
      />
      {canCorrect ? (
        <SceneIconButton
          label={correctText(part, right === CorrectRight.DIRECT)}
          look={SceneIconButtonLook.TEXT_TOOL}
          onPress={() => session.correct(part)}
          part="correct"
          shape={SceneShape.PENCIL}
        />
      ) : null}
    </ReaderText.Tools>
  );
}

export function useCorrectRight(familyDocument: FamilyDocument): CorrectRight {
  const [right, setRight] = useState(() => correctRight(familyDocument));
  useEffect(() => {
    const follow = async (): Promise<void> => {
      await loadRole();
      setRight(correctRight(familyDocument));
    };
    if (!isGuest()) {
      follow().catch(ignoreFailure);
    }
  }, [familyDocument]);
  return right;
}

type TextToolsProps = {
  part: TextPart;
  right: CorrectRight;
  session: ReadingSession;
  view: ReadingView;
};

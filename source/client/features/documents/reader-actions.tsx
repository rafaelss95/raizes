import type { ReactNode } from 'react';
import { useState } from 'react';
import type { ReadingSession } from '#source/client/scenes/documents/reading-session';
import type { ReadingView } from '#source/client/scenes/documents/reading-view';
import { ChoicePills, ChoicePillsLook } from '#source/client/design-system/choice-pills';
import { ReaderText } from '#source/client/design-system/reader-text';
import { SceneButton, SceneButtonLook, SceneLink } from '#source/client/design-system/scene-button';
import { voiceShape } from '#source/client/features/documents/voice-shape';
import { readingSpeeds, speedRate } from '#source/client/scenes/documents/reading-speed';
import { skipText } from '#source/client/scenes/documents/reading-view';
import { VoiceState } from '#source/client/scenes/documents/reading-voice';
import {
  isHelpedVoice,
  isVoiceHelpOpen,
  storeVoiceHelp,
} from '#source/client/scenes/documents/voice-help';
import { documentTexts, sourceLinkText, speedText } from '#source/client/texts/documents-texts';
import { voiceButtonText, voiceHelpTexts, voiceNotice } from '#source/client/texts/voice-texts';

const speeds = readingSpeeds.map((value) => ({ text: speedText(speedRate(value)), value }));

export function LockedActions({ session, view }: ReaderActionsProps): ReactNode {
  return (
    <ReaderText.Actions>
      <ReaderText.ActionRow>
        {session.isLockedForOther ? <SkipButton session={session} view={view} /> : null}
      </ReaderText.ActionRow>
    </ReaderText.Actions>
  );
}

export function ReaderActions({ session, view }: ReaderActionsProps): ReactNode {
  const { address, sheetAddresses = [] } = session.familyDocument;
  const { state } = view.spoken;
  const shownAddress = sheetAddresses[view.progress?.sheetIndex ?? 0] ?? address;
  return (
    <ReaderText.Actions>
      <ReaderText.Notice>{voiceNotice(state)}</ReaderText.Notice>
      {isHelpedVoice(state) ? <VoiceHelp key={helpKey(state)} state={state} /> : null}
      <ReaderText.SpeedRow>
        <ChoicePills
          chosen={view.speed}
          label={documentTexts.readingSpeed}
          look={ChoicePillsLook.SPEED}
          onChoose={(speed) => session.changeSpeed(speed)}
          options={speeds}
        />
        <SceneButton
          look={SceneButtonLook.LISTEN}
          onPress={() => session.listenOnScreen()}
          part="listen"
          shape={voiceShape(state)}
        >
          {voiceButtonText(state)}
        </SceneButton>
      </ReaderText.SpeedRow>
      <ReaderText.ActionRow>
        <SceneLink address={shownAddress} part="source-link">
          {sourceLinkText(shownAddress)}
        </SceneLink>
        <SkipButton session={session} view={view} />
      </ReaderText.ActionRow>
    </ReaderText.Actions>
  );
}

function SkipButton({ session, view }: ReaderActionsProps): ReactNode {
  const text = skipText(view, session);
  return text == null ? null : (
    <SceneButton look={SceneButtonLook.MAIN} onPress={() => session.goOn()} part="go-on">
      {text}
    </SceneButton>
  );
}

function VoiceHelp({ state }: VoiceHelpProps): ReactNode {
  const [isOpen, setIsOpen] = useState(() => isVoiceHelpOpen(state));
  return (
    <ReaderText.VoiceHelp
      isOpen={isOpen}
      onToggle={(isNowOpen) => {
        setIsOpen(isNowOpen);
        storeVoiceHelp(isNowOpen);
      }}
      steps={voiceHelpTexts.steps}
      title={voiceHelpTexts.title}
    />
  );
}

function helpKey(state: VoiceState): string {
  return String(state === VoiceState.MISSING);
}

type ReaderActionsProps = { session: ReadingSession; view: ReadingView };

type VoiceHelpProps = { state: VoiceState };

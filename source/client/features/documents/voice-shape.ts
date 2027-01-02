import { SceneShape } from '#source/client/design-system/scene-icon';
import { VoiceState } from '#source/client/scenes/documents/reading-voice';

const voiceShapes = {
  [VoiceState.FAILED]: SceneShape.SPEAKER,
  [VoiceState.MISSING]: SceneShape.SPEAKER,
  [VoiceState.PAUSED]: SceneShape.PLAY,
  [VoiceState.SILENT]: SceneShape.SPEAKER,
  [VoiceState.SPEAKING]: SceneShape.PAUSE,
} satisfies Record<VoiceState, SceneShape>;

export function voiceShape(state: VoiceState): SceneShape {
  return voiceShapes[state];
}

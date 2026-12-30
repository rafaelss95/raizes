export function createdVoice(start: number): StoryVoice {
  return { places: new Set(), start, turns: new Map() };
}

export function nextOf(voice: StoryVoice, options: PhraseOptions): string {
  const { name, texts } = options;
  const turn = voice.turns.get(name) ?? voice.start;
  voice.turns.set(name, turn + 1);
  return texts[turn % texts.length] ?? '';
}

export type PhraseOptions = { name: string; texts: ReadonlyArray<string> };

export type StoryVoice = { places: Set<string>; start: number; turns: Map<string, number> };

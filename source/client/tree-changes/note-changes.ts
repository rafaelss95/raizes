import type { NoteChanges } from '#source/client/tree-changes/change-types';

const LEAST_SHARED_WORDS = 0.5;
const SPACE_PATTERN = /\s+/u;

export function noteChanges(
  oldNotes: ReadonlyArray<string>,
  writtenNotes: ReadonlyArray<string>,
): NoteChanges {
  const added = new Set(writtenNotes.filter((note) => !oldNotes.includes(note)));
  const edited: EditedNote[] = [];
  const removed: string[] = [];
  const gone = new Set(oldNotes.filter((note) => !writtenNotes.includes(note)));
  for (const note of gone) {
    const after = closestNote(note, [...added]);
    if (after == null) {
      removed.push(note);
    } else {
      added.delete(after);
      edited.push({ after, before: note });
    }
  }
  const [rewritten, ...otherRemoved] = removed;
  const [rewriting, ...otherAdded] = added;
  const isOneRewrite = otherRemoved.length + otherAdded.length === 0;
  return isOneRewrite && rewritten != null && rewriting != null
    ? { added: [], edited: [...edited, { after: rewriting, before: rewritten }], removed: [] }
    : { added: [...added], edited, removed };
}

export function notesWith(
  notes: ReadonlyArray<string>,
  { added, edited, removed }: NoteChanges,
): ReadonlyArray<string> {
  const newTexts = new Map(edited.map(({ after, before }) => [before, after]));
  const kept = notes.flatMap((note) =>
    removed.includes(note) ? [] : [newTexts.get(note) ?? note],
  );
  return [...new Set([kept, added].flat())];
}

function closestNote(note: string, others: ReadonlyArray<string>): string | null {
  const [closest = null] = others
    .flatMap((other) => {
      const share = sharedWords(note, other);
      return share < LEAST_SHARED_WORDS ? [] : [{ other, share }];
    })
    .toSorted((one, other) => other.share - one.share);
  return closest?.other ?? null;
}

function sharedWords(one: string, other: string): number {
  const words = new Set(one.split(SPACE_PATTERN));
  const others = new Set(other.split(SPACE_PATTERN));
  const shared = [...words].filter((word) => others.has(word));
  return shared.length / Math.max(words.size, others.size);
}

type EditedNote = NoteChanges['edited'][number];

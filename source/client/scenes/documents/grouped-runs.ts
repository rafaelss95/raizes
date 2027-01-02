import type { GlossaryEntry } from '#source/client/glossary/glossary-entries';
import type { ReadingRun } from '#source/client/scenes/documents/reading-texts';

export function groupedRuns(runs: ReadonlyArray<ReadingRun>): ReadonlyArray<RunGroup> {
  const groups: OpenGroup[] = [];
  for (const run of runs) {
    const last = groups.at(-1);
    if (last?.entry === run.entry && last.personId === run.personId) {
      last.runs.push(run);
    } else {
      groups.push({ entry: run.entry, personId: run.personId, runs: [run], start: run.start });
    }
  }
  return groups;
}

type GroupLook = { entry: GlossaryEntry | null; personId: string | null; start: number };

type GroupRuns = { runs: ReadonlyArray<ReadingRun> };

type OpenGroup = GroupLook & OpenRuns;

type OpenRuns = { runs: ReadingRun[] };

type RunGroup = GroupLook & GroupRuns;

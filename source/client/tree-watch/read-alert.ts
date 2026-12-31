import type { AlertSide, FoundAlert } from '#source/client/tree-watch/alert-types';
import { listAt, textAt } from '#source/client/app/api-client';
import { SubjectKind } from '#source/client/family/family-types';
import { SideKind } from '#source/client/tree-watch/alert-types';
import { valueAt } from '#source/infrastructure/json-values';

const sideKinds = new Map<string, SideKind>(Object.values(SideKind).map((kind) => [kind, kind]));
const subjectKinds = new Map<string, SubjectKind>(
  Object.values(SubjectKind).map((kind) => [kind, kind]),
);

export function foundAlertOrNull(entry: unknown): FoundAlert | null {
  const id = textAt(entry, 'id');
  const [one, other] = listAt(entry, 'sides').flatMap((side) => sideOrNull(side) ?? []);
  return id.length === 0 || one == null || other == null
    ? null
    : {
        foundAt: textAt(entry, 'foundAt'),
        hasLivingPerson: valueAt(entry, 'hasLivingPerson') !== false,
        id,
        personIds: listAt(entry, 'personIds').filter((personId) => typeof personId === 'string'),
        sides: [one, other],
        title: textAt(entry, 'title'),
      };
}

function sideOrNull(side: unknown): AlertSide | null {
  const kind = sideKinds.get(textAt(side, 'kind'));
  const subject = valueAt(side, 'subject');
  const subjectKind = subjectKinds.get(textAt(subject, 'kind'));
  return kind == null || subjectKind == null
    ? null
    : {
        kind,
        subject: { id: textAt(subject, 'id'), kind: subjectKind },
        text: textAt(side, 'text'),
      };
}

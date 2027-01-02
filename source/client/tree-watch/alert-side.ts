import type { AlertSide } from '#source/client/tree-watch/alert-types';
import { family, findPerson } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import { openSideText, sideLabel, treeWatchTexts } from '#source/client/texts/tree-watch-texts';
import { SideKind } from '#source/client/tree-watch/alert-types';

const emptyTexts: Readonly<Partial<Record<SideKind, string>>> = {
  [SideKind.PERSON]: treeWatchTexts.withoutDates,
  [SideKind.STILL_ALIVE]: treeWatchTexts.withoutDeath,
};

export function shownSide({ kind, subject, text }: AlertSide): ShownSide {
  const { id } = subject;
  const isDocument = subject.kind === SubjectKind.DOCUMENT;
  const document = family().documents.find((each) => each.id === id);
  const place = (isDocument ? document?.title : findPerson(id)?.name) ?? '';
  const label = sideLabel(kind, isDocument);
  const value = text.length === 0 ? (emptyTexts[kind] ?? '') : text;
  return { description: `${label}: ${value}. ${openSideText(place)}`, label, place, value };
}

type ShownSide = { description: string; label: string; place: string; value: string };

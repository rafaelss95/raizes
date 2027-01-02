import { expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { TextPart } from '#source/client/family/document-text';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlsLike } from '#tests/client/controls/fakes/controls-page';
import { reactWindows } from '#tests/client/windows/react-windows';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';
import { familyWithPerson } from '#tests/support/scene-family';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const CLOSED_IN_MILLISECONDS = 2500;
const LEAST_TEXT_LENGTH = 30;
const TIMEOUT_IN_MILLISECONDS = 60_000;
const withoutWindow = new Set([
  WindowName.ABSENCE,
  WindowName.ACCESS,
  ...reactWindows.map(({ name }) => name),
  WindowName.ADMINISTRATION,
  WindowName.DOTS,
  WindowName.LIVES,
  WindowName.DOCUMENT,
  WindowName.FILTERS,
  WindowName.JOURNEY,
  WindowName.LINEAGE,
  WindowName.NOTIFICATIONS,
  WindowName.OPENING,
  WindowName.SUGGESTION,
  WindowName.TIMELINE,
  WindowName.TOUR,
]);
const family = { ...familyWithPerson('aunt', {}), hypotheses: sampleHypotheses };
const names = Object.values(WindowName).filter((name) => !withoutWindow.has(name));
const values = new Map([
  [WindowName.CORRECTION, `book,${TextPart.TRANSCRIPTION}`],
  [WindowName.DOSSIER, 'aunt'],
  [WindowName.EDIT, 'aunt'],
  [WindowName.EXPORT, 'file'],
  [WindowName.HYPOTHESIS, 'inside'],
  [WindowName.PHOTO, 'aunt'],
  [WindowName.RECOLLECTION, 'aunt'],
  [WindowName.REPORT, 'descendants'],
  [WindowName.STORIES, 'lago'],
  [WindowName.UNLINK, 'child'],
]);

function isShown(element: FakeElement | null): boolean {
  return element == null || (!element.hidden && isShown(element.parent));
}

function shownWindows(): ReadonlyArray<FakeElement> {
  return controlsLike({ role: 'dialog' }).filter((element) => isShown(element));
}

async function settle(): Promise<void> {
  await settledAnswers();
  await vi.advanceTimersByTimeAsync(CLOSED_IN_MILLISECONDS);
  await settledAnswers();
}

async function textIn(name: WindowName): Promise<string> {
  const earlier = new Set(shownWindows());
  showWindow(name, values.get(name) ?? '');
  await settle();
  const element = shownWindows().find((shown) => !earlier.has(shown));
  const text = element?.textContent.replaceAll(/\s+/gu, ' ').trim() ?? '';
  const isOpen = openWindows().has(name);
  closeWindow(name);
  await settle();
  return isOpen ? text : '';
}

test(
  'opens no window without something to read',
  async () => {
    openWholePage({ family });
    serveWorker(ADMINISTRATOR_EMAIL);
    const texts = new Map<WindowName, string>();
    for (const name of names) {
      texts.set(name, await textIn(name));
    }
    const shortTexts = [...texts].filter(([, { length }]) => length < LEAST_TEXT_LENGTH);
    expect(shortTexts).toStrictEqual([]);
  },
  TIMEOUT_IN_MILLISECONDS,
);

import { beforeEach, expect, test } from 'vitest';
import { loadStartPerson, storeStartPerson } from '#source/client/app/start-person';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { shownStories } from '#source/client/stories/shown-stories';
import { StoriesTab } from '#source/client/stories/stories-tabs';
import { storyFamily } from '#tests/support/story-family';

function openedBranch(): string {
  return shownStories(StoriesTab.BRANCHES).subject;
}

beforeEach(() => {
  setFamily({ ...storyFamily, branches: storyFamily.branches.toReversed() });
  loadStartPerson('family.example.test');
});

test('opens the first branch for someone outside them all', () =>
  expect(openedBranch()).toBe(storyFamily.branches.at(-1)?.id));

test('opens the branch of the viewer', () => {
  setViewer('traveler');
  expect(openedBranch()).toBe('lago');
});

test('opens the branch of the person that a guest chose', () => {
  storeStartPerson('traveler');
  expect(openedBranch()).toBe('lago');
});

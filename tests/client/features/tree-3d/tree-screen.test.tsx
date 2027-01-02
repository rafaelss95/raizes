import { fireEvent, screen, waitFor } from '@testing-library/react';
import { setConsoleFunction } from 'three';
import { beforeEach, expect, onTestFinished, test, vi } from 'vitest';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { leaveRoot } from '#source/client/app/react-root';
import { ViewId, viewState } from '#source/client/app/view-state';
import { sceneRenderer } from '#source/client/design-system/scene-renderer';
import { allBranchIds } from '#source/client/family/branches';
import { setFamily } from '#source/client/family/family-store';
import { firmestFirst } from '#source/client/family/path-level';
import { anyTrait } from '#source/client/family/person-traits';
import { elementOf } from '#source/client/page/dom';
import { currentTree, forgetTree, namesCanvas } from '#source/client/scenes/tree-3d/open-tree';
import { startTree3D } from '#source/client/scenes/tree-3d/tree-3d';
import { pageCopy } from '#source/client/texts/page-texts';
import { FakeRenderer } from '#tests/client/features/tree-3d/fake-renderer';
import { recordingContext } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sampleFamily } from '#tests/support/sample-family';

vi.mock(import('#source/client/design-system/scene-renderer'), () => ({
  sceneRenderer: vi.fn<typeof sceneRenderer>(),
}));

const KNOWN_WARNING = 'THREE.Clock: This module has been deprecated';
const SCREEN_HEIGHT_IN_PIXELS = 600;
const SCREEN_WIDTH_IN_PIXELS = 800;
const actions = {
  selectPerson: vi.fn<(id: string) => void>(),
  showNotice: vi.fn<(text: string) => void>(),
  switchView: vi.fn<(view: ViewId) => void>(),
};

beforeEach(() => {
  setConsoleFunction((kind, message) => {
    if (!message.includes(KNOWN_WARNING)) {
      console[kind](message);
    }
  });
  vi.clearAllMocks();
  forgetTree();
});

async function openTree(
  id: string | null,
  preference = MotionPreference.REDUCED,
): Promise<FakeRenderer> {
  const renderer = new FakeRenderer();
  vi.mocked(sceneRenderer, { partial: true }).mockReturnValue(renderer);
  await showTree(id, preference);
  await waitFor(() =>
    expect(renderer.render).toHaveBeenCalledWith(expect.anything(), expect.anything()),
  );
  return renderer;
}

async function showTree(id: string | null, preference: MotionPreference): Promise<void> {
  showScreenPage();
  preferMotion(preference);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  Object.assign(HTMLCanvasElement.prototype, { getContext: () => recordingContext([]) });
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(SCREEN_HEIGHT_IN_PIXELS);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(SCREEN_WIDTH_IN_PIXELS);
  setFamily(sampleFamily);
  Object.assign(viewState, {
    branches: allBranchIds(),
    confirmations: firmestFirst,
    focusedId: id,
    rootId: 'child',
    traits: anyTrait,
    view: ViewId.TREE_3D,
  });
  registerPageActions(actions);
  const viewer = elementOf('tree-3d', HTMLElement);
  viewer.hidden = false;
  onTestFinished(() => settled(() => leaveRoot(viewer)));
  await settled(startTree3D);
  await settled(() => pageAction('renderTree3D')());
}

test('draws the tree, and lights the hint for who prefers less motion', async () => {
  const renderer = await openTree(null);
  expect(renderer.setSize).toHaveBeenCalledWith(
    SCREEN_WIDTH_IN_PIXELS,
    SCREEN_HEIGHT_IN_PIXELS,
    expect.anything(),
  );
  expect(screen.getByText(pageCopy.tree3DHint)).toBeVisible();
  expect(screen.queryByTestId('scene-caption')).toBeNull();
  expect(screen.getByTestId('scene-names')).toBe(namesCanvas());
});

test('tells who was chosen, with the years', async () => {
  await openTree('grandfather');
  const caption = screen.getByTestId('scene-caption');
  expect(caption).toHaveTextContent('Gil Lago Filho');
  expect(caption).toHaveTextContent('1930');
});

test('answers the buttons of the caption', async () => {
  await openTree('father');
  await settled(() => {
    fireEvent.click(screen.getByRole('button', { name: pageCopy.showPerson }));
  });
  expect(actions.selectPerson).toHaveBeenCalledWith('father');
  await settled(() => {
    fireEvent.click(screen.getByRole('button', { name: pageCopy.showAll }));
  });
  expect(currentTree()?.chosen).toBeNull();
  expect(screen.queryByTestId('scene-caption')).toBeNull();
});

test('moves the tree frame by frame when motion is free', async () => {
  await openTree(null, MotionPreference.FREE);
  const opened = currentTree();
  expect.assert(opened != null);
  const { clock } = opened;
  await waitFor(() => expect(opened.clock).toBeGreaterThan(clock));
});

test('frees the graphics when the tree is forgotten', async () => {
  const renderer = await openTree(null);
  await settled(forgetTree);
  await waitFor(() => expect(renderer.dispose).toHaveBeenCalledOnce());
  expect(screen.queryByTestId('scene')).toBeNull();
});

test('goes back to the canopy when the device has no 3D graphics', async () => {
  vi.mocked(sceneRenderer).mockImplementation(() => {
    throw new TypeError('There is no WebGL.');
  });
  await showTree(null, MotionPreference.REDUCED);
  await waitFor(() => expect(actions.switchView).toHaveBeenCalledWith(ViewId.CANOPY, true));
  expect(currentTree()).toBeNull();
});

test('goes back to the canopy when a shader fails', async () => {
  await openTree(null);
  const [[, onFail] = []] = vi.mocked(sceneRenderer).mock.calls;
  await settled(() => onFail?.());
  expect(actions.switchView).toHaveBeenCalledWith(ViewId.CANOPY, true);
});

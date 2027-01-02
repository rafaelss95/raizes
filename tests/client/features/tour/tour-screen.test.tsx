import type { Mock } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { StepMaker, TourStep } from '#source/client/tour/tour-steps';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { TourScreen } from '#source/client/features/tour/tour-screen';
import { tourTexts } from '#source/client/texts/tour-texts';

const { leaveTour, tourSteps } = vi.hoisted(() => ({
  leaveTour: vi.fn<() => void>(),
  tourSteps: vi.fn<() => ReadonlyArray<StepMaker>>(),
}));

vi.mock(import('#source/client/tour/tour-end'), () => ({ leaveTour }));
vi.mock(import('#source/client/tour/tour-steps'), () => ({ tourSteps }));

const FRAME_COUNT = 3;
const SCREEN_HEIGHT_IN_PIXELS = 700;
const targetBox = { height: 40, left: 20, top: 540, width: 100 };

beforeEach(() => {
  leaveTour.mockClear();
  vi.stubGlobal('innerHeight', SCREEN_HEIGHT_IN_PIXELS);
  document.body.innerHTML = '<div data-element="viewport"></div>';
  Object.assign(Element.prototype, { scrollIntoView: vi.fn<() => void>() });
});

function newTarget(): Element {
  const element = document.createElement('div');
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(targetBox.left, targetBox.top, targetBox.width, targetBox.height),
  );
  return element;
}

function newStep(title: string, look: Partial<TourStep> = {}): TourStep {
  const element = newTarget();
  return {
    next: `Depois de ${title}`,
    target: () => element,
    text: `Sobre ${title}`,
    title,
    ...look,
  };
}

function openScreen(steps: ReadonlyArray<TourStep>): Mock<() => void> {
  const onClose = vi.fn<() => void>();
  tourSteps.mockReturnValue(steps.map((step) => (): TourStep => step));
  render(
    <MotionScope>
      <TourScreen onClose={onClose} value="" />
    </MotionScope>,
  );
  return onClose;
}

test('walks through the steps and leaves at the last one', () => {
  const onNext = vi.fn<() => void>();
  openScreen([newStep('Um', { onNext }), newStep('Dois')]);
  expect(screen.getByRole('dialog', { name: tourTexts.label })).toHaveTextContent('1 de 2');
  fireEvent.click(screen.getByRole('button', { name: 'Depois de Um' }));
  expect(onNext).toHaveBeenCalledOnce();
  expect(screen.getByRole('heading', { name: 'Dois' })).toBeInTheDocument();
  expect(screen.getByText('2 de 2')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: tourTexts.skip })).toBeNull();
  expect(leaveTour).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Depois de Dois' }));
  expect(leaveTour).toHaveBeenCalledOnce();
});

test('leaves from the skip button', () => {
  openScreen([newStep('Um'), newStep('Dois')]);
  fireEvent.click(screen.getByRole('button', { name: tourTexts.skip }));
  expect(leaveTour).toHaveBeenCalledOnce();
});

test('lights the target and shows the note once the light arrives', async () => {
  openScreen([newStep('Um')]);
  await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('data-ready'));
  await waitFor(() =>
    expect(screen.getByTestId('spotlight-light')).toHaveStyle({
      height: '52px',
      left: '14px',
      top: '534px',
      width: '112px',
    }),
  );
});

test('does what the lighted button says', () => {
  const onTouch = vi.fn<() => void>();
  const onClose = openScreen([newStep('Um', { onTouch })]);
  fireEvent.click(screen.getByTestId('spotlight-light'));
  expect(onClose).toHaveBeenCalledOnce();
  expect(onTouch).toHaveBeenCalledOnce();
  expect(leaveTour).not.toHaveBeenCalled();
});

test('goes forward from a light with nothing of its own to do', () => {
  openScreen([newStep('Um'), newStep('Dois')]);
  fireEvent.click(screen.getByTestId('spotlight-light'));
  expect(screen.getByRole('heading', { name: 'Dois' })).toBeInTheDocument();
});

test('goes back when the target leaves the screen, and closes at the first step', async () => {
  const targets: Targets = { first: newTarget(), second: newTarget() };
  const onClose = openScreen([
    newStep('Um', { target: () => targets.first }),
    newStep('Dois', { target: () => targets.second }),
  ]);
  fireEvent.click(screen.getByRole('button', { name: 'Depois de Um' }));
  targets.second = null;
  await expect(screen.findByRole('heading', { name: 'Um' })).resolves.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
  targets.first = null;
  await waitFor(() => expect(onClose).toHaveBeenCalledWith());
});

test('waits without closing while the opening covers it', async () => {
  const opening = render(<div data-element="opening" />);
  const target = vi.fn<() => null>(() => null);
  const onClose = openScreen([newStep('Um', { target })]);
  const search = vi.spyOn(document, 'querySelector');
  await waitFor(() => expect(search.mock.calls.length).toBeGreaterThan(FRAME_COUNT));
  expect(onClose).not.toHaveBeenCalled();
  opening.unmount();
  await waitFor(() => expect(onClose).toHaveBeenCalledWith());
});

test('answers the keyboard before the page does', async () => {
  const answerPage = vi.fn<() => void>();
  document.addEventListener('keydown', answerPage);
  openScreen([newStep('Um'), newStep('Dois')]);
  const note = screen.getByRole('dialog');
  await waitFor(() => expect(note).toHaveFocus());
  fireEvent.keyDown(note, { key: 'Enter' });
  expect(screen.getByRole('heading', { name: 'Dois' })).toBeInTheDocument();
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(leaveTour).toHaveBeenCalledOnce();
  expect(answerPage).not.toHaveBeenCalled();
  document.removeEventListener('keydown', answerPage);
});

type Targets = { first: Element | null; second: Element | null };

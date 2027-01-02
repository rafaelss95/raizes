import { fireEvent, screen } from '@testing-library/react';
import { expect, onTestFinished, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { leaveRoot } from '#source/client/app/react-root';
import { startDrawnLegend } from '#source/client/controls/drawn-legend';
import { startLegendPopup } from '#source/client/controls/legend-popup';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { elementOf } from '#source/client/page/dom';
import { cardCopy } from '#source/client/texts/card-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';

test('shows the legend with its button and hides it with a press outside', async () => {
  await openLegend(sceneFamily);
  const popup = screen.getByRole('group', { name: pageShellTexts.legend });
  expect(popup).toHaveAttribute('id', 'legend-popup');
  fireEvent.pointerDown(screen.getByText(pageCopy.legendMarried));
  expect(popup).toBeInTheDocument();
  await settled(() => {
    fireEvent.pointerDown(document.body);
  });
  expect(popup).not.toBeInTheDocument();
});

test('shows an example card with its flag and each side of the family', async () => {
  await openLegend(sceneFamily);
  expect(screen.getByTestId('legend-flag')).toHaveAttribute(
    'src',
    expect.stringContaining('data:image/svg+xml'),
  );
  expect(screen.getByText('Lago')).toBeInTheDocument();
  expect(screen.getByText('Bosque')).toBeInTheDocument();
});

test('draws each cross, so that it stands at the height of its text', async () => {
  await openLegend(sceneFamily);
  expect(screen.getByTestId('legend-popup')).not.toHaveTextContent(cardCopy.cross);
});

test.each([
  { isShown: false, proof: Proof.FAMILY },
  { isShown: true, proof: Proof.INDEXED },
])('explains the indexed records when someone has the proof $proof', async ({ isShown, proof }) => {
  const people = sceneFamily.people.map((person) => ({ ...person, proof }));
  await openLegend({ ...sceneFamily, people });
  expect(screen.queryAllByText(pageCopy.legendIndexed)).toHaveLength(Number(isShown));
});

test.each([
  { isGuest: false, isShown: true },
  { isGuest: true, isShown: false },
])('explains who is new only to the family: guest $isGuest', async ({ isGuest, isShown }) => {
  await openLegend({ ...sceneFamily, isGuest });
  expect(screen.queryAllByText(pageCopy.legendNewcomer)).toHaveLength(Number(isShown));
});

test('reads the sample of each badge before what it means', async () => {
  await openLegend(sceneFamily);
  const popup = screen.getByTestId('legend-popup');
  expect(popup).toHaveTextContent(`${pageCopy.legendRepeatedSample} ${pageCopy.legendRepeated}`);
  expect(popup).toHaveTextContent(`${pageCopy.legendNewcomerSample} ${pageCopy.legendNewcomer}`);
});

async function openLegend(family: Family): Promise<void> {
  showScreenPage();
  setFamily(family);
  const place = elementOf('legend-place', HTMLElement);
  onTestFinished(() => settled(() => leaveRoot(place)));
  await settled(() => {
    startLegendPopup();
    startDrawnLegend();
  });
  await settled(() => elementOf('legend-button', HTMLElement).click());
}

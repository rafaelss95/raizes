import { render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { viewCopy } from '#source/client/texts/view-texts';
import { FamilyPortrait } from '#source/client/views/family-portrait';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';

const SIBLING_COUNT = 2;

function portraitOf(id: string): HTMLElement {
  render(<FamilyPortrait id={id} isEntering={false} />);
  return screen.getByTestId('portrait');
}

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test('draws the portrait of the start person without a trail', () => {
  const portrait = portraitOf('child');
  expect(screen.queryByRole('navigation')).toBeNull();
  expect(screen.getByLabelText(viewCopy.siblingPlace(1, SIBLING_COUNT))).toBeVisible();
  expect(portrait.innerHTML).toContain('--before-count: 0');
  expect(portrait.innerHTML).toContain('--after-count: 1');
  expect(screen.queryByTestId('children')).toBeNull();
});

test('draws the partners who are together before the former ones', () => {
  const portrait = portraitOf('father');
  const trail = screen.getByRole('navigation', { name: viewCopy.trail });
  expect(within(trail).getByText('Pai')).toHaveAttribute('aria-current', 'true');
  const text = portrait.textContent;
  expect(text.indexOf('Casado com')).toBeLessThan(text.indexOf('Foi casado com'));
  expect(within(screen.getByTestId('children')).queryByRole('heading')).toBeNull();
});

test('asks for the parents nobody knows yet', () => {
  portraitOf('companion');
  const buttons = screen.getAllByRole('button', { name: new RegExp(viewCopy.suggest, 'u') });
  expect(buttons.map(({ dataset }) => dataset.suggest)).toStrictEqual(['companion', 'companion']);
});

test('marks the parents and the children whose link is probable', () => {
  const probable = { parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: probable, father: probable }));
  expect(portraitOf('father').innerHTML).toContain('weak-parentage');
  expect(screen.getByText('parentesco: provável')).toBeVisible();
  expect(screen.getByText(', parentesco: provável')).toBeInTheDocument();
});

test('marks no link that a document proves', () => {
  const proven = { proof: Proof.ORIGINAL };
  setFamily(familyWith({ child: proven, father: proven, half: proven }));
  expect(portraitOf('father').innerHTML).not.toContain('weak-parentage');
});

test('shows where the person in focus was born, as the page of the person does', () => {
  const places = [
    { label: 'Morava em', place: 'Recife, PE, Brasil' },
    { fact: LifeFact.BIRTH, label: 'Nascimento', place: 'Porto, SP, Brasil' },
  ];
  setFamily(familyWith({ child: { birth: '02/03/2001', places, shortBirth: 'n. 2001' } }));
  const portrait = portraitOf('child');
  expect(portrait).toHaveTextContent(' · Porto/SP');
  expect(portrait).not.toHaveTextContent('Recife');
});

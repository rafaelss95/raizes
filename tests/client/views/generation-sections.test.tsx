import { render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { peopleTexts } from '#source/client/texts/people-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { currentGenerations } from '#source/client/views/current-generations';
import { Generations } from '#source/client/views/generation-sections';
import { sampleFamily } from '#tests/support/sample-family';

function showGenerations(currentLevel: number | null = null): void {
  render(<Generations currentLevel={currentLevel} list={currentGenerations()} />);
}

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.branches = ['lago', 'bosque'];
  viewState.rootId = 'child';
});

test('draws one section for each generation, the oldest first', () => {
  showGenerations();
  const links = within(screen.getByRole('navigation')).getAllByRole('button');
  expect(links.map(({ dataset }) => dataset.generationLink)).toStrictEqual(['2', '1', '0']);
  const heading = screen.getByRole('heading', { level: 2, name: 'Geração de Ana Clara' });
  expect(heading.parentElement).toHaveTextContent('2 pessoas');
  expect(screen.getByRole('heading', { level: 3, name: /^Base da árvore/u })).toHaveTextContent(
    'filha de Beto e Clara',
  );
});

test('marks only the generation where the visitor is', () => {
  showGenerations(1);
  const marked = screen.getAllByRole('button', { current: true });
  expect(marked.map(({ dataset }) => dataset.generationLink)).toStrictEqual(['1']);
});

test('speaks to the viewer and names the younger generations', () => {
  setViewer('grandfather');
  viewState.rootId = 'grandfather';
  showGenerations();
  expect(screen.getByRole('heading', { name: viewCopy.viewerGeneration.heading })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Geração dos filhos' })).toBeVisible();
});

test('names the generation after who is not a child', () => {
  viewState.rootId = 'aunt';
  showGenerations();
  expect(screen.getByRole('heading', { name: viewCopy.youngerGeneration.heading })).toBeVisible();
});

test('says that nobody is in the chosen branches', () => {
  render(<Generations currentLevel={null} list={{ direct: new Set(), generations: [] }} />);
  expect(screen.getByText(peopleTexts.empty)).toBeVisible();
});

import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { setViewer } from '#source/client/app/viewer';
import { sheetPlaceText } from '#source/client/texts/documents-texts';
import {
  openReader,
  passTime,
  pressPart,
  reader,
  showReaderPage,
} from '#tests/client/scenes/fakes/reader-page';
import { sampleDocument } from '#tests/support/scene-family';

function partOf(id: string, page: number): FamilyDocument {
  const sheetAddresses = [`https://example.test/${id}/1`, `https://example.test/${id}/2`];
  return { ...sampleDocument, id, sheetAddresses, title: `Will of Gil, folha ${String(page)}` };
}

test('goes on to the next part of the same document, and back', async () => {
  setViewer(null);
  showReaderPage();
  await openReader(partOf('first', 1), {}, [partOf('second', 2)]);
  await passTime(1000);
  const turns: string[] = [];
  for (const button of ['next', 'next', 'next', 'previous', 'previous']) {
    pressPart(`${button}-sheet`);
    await passTime(1000);
    turns.push(reader.sheetPlace);
  }
  const places = [2, 3, 4, 3, 2];
  expect(turns).toStrictEqual(places.map((place) => sheetPlaceText(place, 4)));
  expect(screen.getByTestId('source-link')).toHaveAttribute('href', 'https://example.test/first/2');
});

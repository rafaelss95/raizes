import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SampleName } from '#source/client/scenes/book-preview/samples';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { useStoreValue } from '#source/client/app/use-store';
import { measureBook } from '#source/client/scenes/book/book-measure';
import { bookSelection, chosenParts } from '#source/client/scenes/book/book-selection';
import { bookOrder } from '#source/client/scenes/book/book-types';

export function useChosenParts(): ReadonlySet<BookPart> {
  const key = useStoreValue(bookSelection, () => [...chosenParts()].join(' '));
  return useMemo(() => {
    const names = new Set(key.split(' '));
    return new Set(bookOrder.filter((part) => names.has(part)));
  }, [key]);
}

export function useEnlargedPage(): EnlargedPage {
  const [name, setName] = useState<SampleName | null>(null);
  return { name, onLeft: useCallback(() => setName(null), []), onShow: setName };
}

export function useMeasuredBook(): void {
  useEffect(() => measureBook(), []);
}

type EnlargedPage = {
  name: SampleName | null;
  onLeft: () => void;
  onShow: (name: SampleName | null) => void;
};

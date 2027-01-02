import { expect, test, vi } from 'vitest';
import {
  listenToMetDocuments,
  meetDocument,
  meetLastDocument,
} from '#source/client/family/met-documents';

test('tells of the document that opened before anyone listened', () => {
  const onMeet = vi.fn<(id: string) => void>();
  meetLastDocument();
  meetDocument('early');
  listenToMetDocuments(onMeet);
  meetLastDocument();
  expect(onMeet).toHaveBeenLastCalledWith('early');
  meetDocument('late');
  expect(onMeet).toHaveBeenLastCalledWith('late');
});

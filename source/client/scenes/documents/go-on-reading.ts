import type { ShownDocument } from '#source/client/scenes/documents/place-choice';
import { ReadingStage } from '#source/client/scenes/documents/reading-stage';
import { clearMarkedTexts } from '#source/client/scenes/documents/text-places';

export function goOnReading(
  { elements, reader }: ShownDocument,
  reopen: (id: string) => void,
): void {
  switch (reader.stage) {
    case ReadingStage.FINISHED:
      clearMarkedTexts(elements.text);
      reader.readAgain();
      break;
    case ReadingStage.LOADING:
      if (reader.familyDocument != null) {
        reopen(reader.familyDocument.id);
      }
      break;
    case ReadingStage.READING:
      reader.skip();
      break;
  }
}

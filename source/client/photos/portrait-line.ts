import type { Portrait } from '#source/client/family/portrait';
import { PortraitKind } from '#source/client/family/portrait';
import { photoTexts } from '#source/client/texts/photo-texts';

export function portraitLine({ credit, kind }: Portrait): string | null {
  switch (kind) {
    case PortraitKind.IMAGINED:
      return [photoTexts.imagined, credit ?? []].flat().join(' ');
    case PortraitKind.PHOTO:
      return credit ?? null;
  }
}

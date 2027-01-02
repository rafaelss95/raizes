import type { ReactNode } from 'react';
import { useFamily } from '#source/client/app/use-page-state';
import { Space, Stack } from '#source/client/design-system/layout';
import { Leading, Paragraph, TextSize } from '#source/client/design-system/typography';
import { exportContentsText } from '#source/client/texts/export-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function TreeFileBody(): ReactNode {
  const { people } = useFamily();
  const texts = [
    exportContentsText(people.length),
    pageCopy.exportFormat,
    pageCopy.exportProof,
    pageCopy.exportLiving,
  ];
  return (
    <Stack gap={Space.ROOMY}>
      {texts.map((text) => (
        <Paragraph key={text} leading={Leading.READING} size={TextSize.SIZE_15}>
          {text}
        </Paragraph>
      ))}
    </Stack>
  );
}

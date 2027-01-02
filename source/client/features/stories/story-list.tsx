import type { ReactNode } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { StoryPart } from '#source/client/stories/branch-story';
import { personAddress } from '#source/client/app/page-address';
import { AddressLink } from '#source/client/design-system/address-link';
import { Reading, ReadingLook } from '#source/client/design-system/reading';
import { openPersonFromStories } from '#source/client/features/stories/open-from-stories';
import { branchStory } from '#source/client/stories/branch-story';
import { storyTextParts } from '#source/client/stories/story-names';

export function storyList(branchId: string): ReadonlyArray<GrowingSection> {
  return branchStory(branchId).map((part) => storySection(part));
}

function storySection({
  id,
  paragraphs,
  route,
  summary,
  title,
  warnings,
}: StoryPart): GrowingSection {
  const texts = [
    [summary, route].flatMap((text) => (text.length === 0 ? [] : { look: ReadingLook.SOFT, text })),
    warnings.map((text) => ({ look: ReadingLook.WARNING, text })),
    paragraphs.map((text) => ({ look: ReadingLook.PLAIN, text })),
  ].flat();
  return {
    frame: (rows) => <Reading.Section title={title}>{rows}</Reading.Section>,
    key: id,
    rows: texts.map(
      ({ look, text }) =>
        (): ReactNode =>
          storyText(text, look),
    ),
  };
}

function storyText(text: string, look: ReadingLook): ReactNode {
  return (
    <Reading.Text key={text} look={look}>
      {storyTextParts(text).map(({ personId, start, text: shownText }) =>
        personId == null ? (
          shownText
        ) : (
          <AddressLink
            address={personAddress(personId)}
            key={start}
            menuTarget={personId}
            onPress={() => openPersonFromStories(personId)}
          >
            {shownText}
          </AddressLink>
        ),
      )}
    </Reading.Text>
  );
}

import type { StoryPart } from '#source/client/stories/branch-story';
import type { ListSection } from '#source/client/windows/growing-list';
import { personAddress } from '#source/client/app/page-address';
import { hasBestDiscoveries } from '#source/client/discoveries/best-discoveries';
import { family } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { branchStory } from '#source/client/stories/branch-story';
import { discoveriesValue, StoriesTab } from '#source/client/stories/stories-tabs';
import { storyTextParts } from '#source/client/stories/story-names';
import { topicsHtml } from '#source/client/stories/topics';
import { storiesTexts } from '#source/client/texts/stories-texts';

const tabValues = {
  [StoriesTab.BEST]: '',
  [StoriesTab.BRANCHES]: StoriesTab.BRANCHES,
  [StoriesTab.DISCOVERIES]: discoveriesValue(''),
} satisfies Record<StoriesTab, string>;

export function branchesHtml(branchId: string): string {
  const topics = family().branches.map(({ id, name }) => ({
    isChosen: id === branchId,
    name,
    value: id,
  }));
  return topicsHtml(storiesTexts.branchesLabel, topics);
}

export function storiesTabsHtml(chosen: StoriesTab): string {
  const { tabs, tabsLabel } = storiesTexts;
  const shownTabs = Object.values(StoriesTab).filter(
    (tab) => tab !== StoriesTab.BEST || hasBestDiscoveries(),
  );
  const buttons = shownTabs.map(
    (tab) =>
      `<button aria-pressed="${tab === chosen}" class="suggestion-tab" data-stories="${tabValues[tab]}" type="button">${tabs[tab]}</button>`,
  );
  return `<div aria-label="${tabsLabel}" class="suggestion-tabs" role="group">${buttons.join('')}</div>`;
}

export function storyList(branchId: string): ReadonlyArray<ListSection> {
  return branchStory(branchId).map((part) => partSection(part));
}

function linkedHtml(text: string): string {
  return storyTextParts(text)
    .map((part) => {
      const { personId } = part;
      const shownText = escapedHtml(part.text);
      return personId == null
        ? shownText
        : `<a href="${escapedHtml(personAddress(personId))}" data-go-to-person="${personId}">${shownText}</a>`;
    })
    .join('');
}

function partSection({ paragraphs, route, summary, title, warnings }: StoryPart): ListSection {
  const heads = [
    title.length === 0 ? [] : `<h3 class="story-title">${escapedHtml(title)}</h3>`,
    summary.length === 0 ? [] : `<p class="story-summary story-text">${linkedHtml(summary)}</p>`,
    route.length === 0 ? [] : `<p class="story-route story-text">${escapedHtml(route)}</p>`,
    warnings.map((warning) => `<p class="story-text story-warning">${linkedHtml(warning)}</p>`),
  ].flat();
  return {
    closing: '</section>',
    opening: '<section class="story" data-rows>',
    rows: [
      (): string => heads.join(''),
      ...paragraphs.map(
        (paragraph) => (): string => `<p class="story-text">${linkedHtml(paragraph)}</p>`,
      ),
    ],
  };
}

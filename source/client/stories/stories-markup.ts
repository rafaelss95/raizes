import type { StoryPart } from '#source/client/stories/branch-story';
import { personAddress } from '#source/client/app/page-address';
import { family } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { branchStory } from '#source/client/stories/branch-story';
import { discoveriesValue, StoriesTab } from '#source/client/stories/stories-tabs';
import { replacedNames } from '#source/client/stories/story-names';
import { topicsHtml } from '#source/client/stories/topics';
import { storiesTexts } from '#source/client/texts/stories-texts';

const tabValues = {
  [StoriesTab.BRANCHES]: '',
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
  const buttons = Object.values(StoriesTab).map(
    (tab) =>
      `<button aria-pressed="${tab === chosen}" class="suggestion-tab" data-stories="${tabValues[tab]}" type="button">${tabs[tab]}</button>`,
  );
  return `<div aria-label="${tabsLabel}" class="suggestion-tabs" role="group">${buttons.join('')}</div>`;
}

export function storyHtml(branchId: string): string {
  return branchStory(branchId)
    .map((part) => partHtml(part))
    .join('');
}

function linkedHtml(text: string): string {
  const linked = new Set<string>();
  return replacedNames(escapedHtml(text), (id, name) => {
    if (linked.has(id)) {
      return name;
    }
    linked.add(id);
    return `<a href="${escapedHtml(personAddress(id))}" data-go-to-person="${id}">${name}</a>`;
  });
}

function partHtml({ paragraphs, route, summary, title, warnings }: StoryPart): string {
  const htmlParts = [
    title.length === 0 ? [] : `<h3 class="story-title">${escapedHtml(title)}</h3>`,
    summary.length === 0 ? [] : `<p class="story-summary story-text">${linkedHtml(summary)}</p>`,
    route.length === 0 ? [] : `<p class="story-route story-text">${escapedHtml(route)}</p>`,
    warnings.map((warning) => `<p class="story-text story-warning">${linkedHtml(warning)}</p>`),
    paragraphs.map((paragraph) => `<p class="story-text">${linkedHtml(paragraph)}</p>`),
  ].flat();
  return `<section class="story">${htmlParts.join('')}</section>`;
}

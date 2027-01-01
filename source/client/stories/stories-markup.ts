import type { StoryPart } from '#source/client/stories/branch-story';
import { personAddress } from '#source/client/app/page-address';
import { family } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { branchStory } from '#source/client/stories/branch-story';
import { replacedNames } from '#source/client/stories/story-names';
import { storiesTexts } from '#source/client/texts/stories-texts';

export function storyHtml(branchId: string): string {
  return branchStory(branchId)
    .map((part) => partHtml(part))
    .join('');
}

export function storyTabsHtml(branchId: string): string {
  const { branches } = family();
  const tabs = branches.map(
    ({ id, name }) =>
      `<button class="suggestion-tab" type="button" data-story="${escapedHtml(id)}" aria-pressed="${id === branchId}">${escapedHtml(name)}</button>`,
  );
  return `<div class="suggestion-tabs" role="group" aria-label="${storiesTexts.branchesLabel}">${tabs.join('')}</div>`;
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
  const html = [
    title.length === 0 ? [] : `<h3 class="story-title">${escapedHtml(title)}</h3>`,
    summary.length === 0 ? [] : `<p class="story-summary story-text">${linkedHtml(summary)}</p>`,
    route.length === 0 ? [] : `<p class="story-route story-text">${escapedHtml(route)}</p>`,
    warnings.map((warning) => `<p class="story-text story-warning">${linkedHtml(warning)}</p>`),
    paragraphs.map((paragraph) => `<p class="story-text">${linkedHtml(paragraph)}</p>`),
  ].flat();
  return `<section class="story">${html.join('')}</section>`;
}

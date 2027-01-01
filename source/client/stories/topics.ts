import { escapedHtml } from '#source/client/page/dom';

export function topicsHtml(label: string, topics: ReadonlyArray<Topic>): string {
  const buttons = topics.map(
    ({ isChosen, name, value }) =>
      `<button aria-pressed="${isChosen}" class="stories-topic" data-stories="${escapedHtml(value)}" type="button">${escapedHtml(name)}</button>`,
  );
  return `<div aria-label="${label}" class="stories-topics" role="group">${buttons.join('')}</div>`;
}

type Topic = { isChosen: boolean; name: string; value: string };

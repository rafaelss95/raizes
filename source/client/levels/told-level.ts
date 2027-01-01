import type { LinkLevel } from '#source/client/family/link-level';
import { helpButtonHtml, HelpTopic } from '#source/client/controls/help-button';

export function levelLineHtml(level: LinkLevel): string {
  return `<span aria-hidden="true" class="level-line" data-level="${level}"></span>`;
}

export function toldLevelHtml(personId: string, level: LinkLevel, words: string): string {
  return `<div class="level-told">${levelLineHtml(level)}<b class="link-level-name">${words}</b>${helpButtonHtml(HelpTopic.LEVELS, words, personId)}</div>`;
}

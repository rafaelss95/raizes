import type { HelpTopic } from '#source/client/controls/help-button';
import { withHelpHtml } from '#source/client/controls/help-button';
import { escapedHtml } from '#source/client/page/dom';

export function detailLineHtml(label: string, valueHtml: string): string {
  return lineHtml(escapedHtml(label), valueHtml);
}

export function explainedLineHtml(topic: HelpTopic, label: string, valueHtml: string): string {
  return lineHtml(withHelpHtml(topic, label), valueHtml);
}

function lineHtml(labelHtml: string, valueHtml: string): string {
  return `<div class="detail-line"><div class="detail-label">${labelHtml}</div><div class="detail-value">${valueHtml}</div></div>`;
}

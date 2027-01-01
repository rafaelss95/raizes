import { escapedHtml } from '#source/client/page/dom';
import { pageCopy } from '#source/client/texts/page-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export enum HelpTopic {
  FILIATION = 'filiation',
  LINES = 'lines',
  NUMBER = 'number',
}

const explanations = {
  [HelpTopic.FILIATION]: 'aria-describedby="tooltip-filiation"',
  [HelpTopic.LINES]: 'aria-describedby="tooltip-lines"',
  [HelpTopic.NUMBER]: 'aria-describedby="tooltip-number"',
} satisfies Record<HelpTopic, string>;

export function detailLineHtml(label: string, valueHtml: string): string {
  return lineHtml(escapedHtml(label), valueHtml);
}

export function explainedLineHtml(topic: HelpTopic, label: string, valueHtml: string): string {
  const help = escapedHtml(panelCopy.helpWith(label));
  const button = `<button ${explanations[topic]} aria-expanded="false" aria-label="${help}" class="help-button" data-label="${help}" data-tooltip="${topic}" type="button">${pageCopy.questionMark}</button>`;
  return lineHtml(
    `<span class="label-row"><span>${escapedHtml(label)}</span>${button}</span>`,
    valueHtml,
  );
}

function lineHtml(labelHtml: string, valueHtml: string): string {
  return `<div class="detail-line"><div class="detail-label">${labelHtml}</div><div class="detail-value">${valueHtml}</div></div>`;
}

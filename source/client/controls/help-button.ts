import { escapedHtml } from '#source/client/page/dom';
import { pageCopy } from '#source/client/texts/page-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export enum HelpTopic {
  CHILDREN = 'children',
  FILIATION = 'filiation',
  LEVELS = 'levels',
  LINES = 'lines',
  NUMBER = 'number',
  ORIGINS = 'origins',
}

export function helpButtonHtml(topic: HelpTopic, label: string, subjectId = ''): string {
  const help = escapedHtml(panelCopy.helpWith(label));
  const subject = subjectId.length === 0 ? '' : ` data-subject="${subjectId}"`;
  return `<button aria-expanded="false" aria-haspopup="dialog" aria-label="${help}" class="help-button" data-help="${topic}"${subject} type="button">${pageCopy.questionMark}</button>`;
}

export function withHelpHtml(topic: HelpTopic, label: string, text = label): string {
  return `<span class="label-row"><span>${escapedHtml(text)}</span>${helpButtonHtml(topic, label)}</span>`;
}

import type { AncestorLine } from '#source/client/family/ancestor-numbers';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import {
  ancestorLines,
  isProbableLine,
  meetingLineCount,
  sharedStepCount,
} from '#source/client/family/ancestor-numbers';
import { firstName } from '#source/client/family/names';
import { byGender } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { explainedLineHtml, HelpTopic } from '#source/client/panel/detail-line';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';

const SHOWN_LINE_COUNT = 3;

export function ancestorNumberLines(id: string): ReadonlyArray<string> {
  const { rootId } = viewState;
  const lines = ancestorLines(rootId, id);
  const [first, ...others] = lines;
  if (first == null) {
    return [];
  }
  const number = explainedLineHtml(
    HelpTopic.NUMBER,
    ancestorNumberTexts.heading,
    `<b class="ancestor-number">${ancestorNumberTexts.number(first.number)}</b>`,
  );
  return others.length === 0 ? [number] : [number, repeatedHtml(id, lines)];
}

function repeatedText(rootId: string, id: string, count: number): string {
  const word = byGender(id, ancestorNumberTexts.ancestorWords);
  return isViewer(rootId)
    ? ancestorNumberTexts.ofViewer(byGender(id, ancestorNumberTexts.possessive), word, count)
    : ancestorNumberTexts.ofPerson(word, firstName(rootId), count);
}

function lineHtml(line: AncestorLine, sharedCount: number): string {
  const names = line.ids.slice(Math.max(0, sharedCount - 1)).map((id) => firstName(id));
  const doubt = isProbableLine(line)
    ? `<span class="ancestor-line-doubt"><span aria-hidden="true" class="dashed-line"></span>${ancestorNumberTexts.probableLine}</span>`
    : '';
  return `<li class="ancestor-line"><b class="ancestor-line-number">${ancestorNumberTexts.number(line.number)}</b><span class="ancestor-line-steps">${escapedHtml(ancestorNumberTexts.steps(names))}${doubt}</span></li>`;
}

function listHtml(lines: ReadonlyArray<AncestorLine>, sharedCount: number): string {
  const items = lines.map((line) => lineHtml(line, sharedCount));
  return `<ul class="ancestor-lines">${items.join('')}</ul>`;
}

function repeatedHtml(id: string, lines: ReadonlyArray<AncestorLine>): string {
  const sharedCount = sharedStepCount(lines);
  const hidden = lines.slice(SHOWN_LINE_COUNT);
  const more =
    hidden.length === 0
      ? ''
      : `<details><summary class="ancestor-lines-more">${ancestorNumberTexts.moreLines(hidden.length)}</summary>${listHtml(hidden, sharedCount)}</details>`;
  const { rootId } = viewState;
  const title = escapedHtml(repeatedText(rootId, id, lines.length));
  const count = meetingLineCount(rootId, id);
  const badge =
    count === 0
      ? ''
      : `<span aria-hidden="true" class="repeated-badge">${ancestorNumberTexts.badge(count)}</span>`;
  return explainedLineHtml(
    HelpTopic.LINES,
    ancestorNumberTexts.linesHeading,
    `<div class="ancestor-lines-title"><b class="link-level-name">${title}</b>${badge}</div>${listHtml(lines.slice(0, SHOWN_LINE_COUNT), sharedCount)}${more}`,
  );
}

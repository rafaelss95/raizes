import { escapedHtml } from '#source/client/page/dom';
import { journalTexts, moreText } from '#source/client/texts/journal-texts';

export enum ChipTone {
  FOUND = 'found',
  QUIET = 'quiet',
  WAITING = 'waiting',
}

export function chipHtml({ text, tone }: JournalChip): string {
  return `<span class="journal-chip" data-tone="${tone}">${text}</span>`;
}

export function foldHtml(title: string, hint: string, html: string): string {
  const small = hint.length === 0 ? '' : `<small class="journal-hint">${escapedHtml(hint)}</small>`;
  return `<details class="journal-fold"><summary class="journal-fold-title"><span><b>${title}</b>${small}</span></summary>${html}</details>`;
}

export function journalRowHtml(row: JournalRow): string {
  const { address = '', details, inquiryId, text, title } = row;
  const words = details.flatMap(([label, detail]) =>
    detail.length === 0
      ? []
      : [`<small class="journal-detail"><b>${label}:</b> ${escapedHtml(detail)}</small>`],
  );
  const link =
    address.length === 0
      ? ''
      : `<a class="journal-link" href="${escapedHtml(address)}" rel="noopener" target="_blank">${journalTexts.seeSource}</a>`;
  const html = `<span class="journal-head"><b class="journal-name">${escapedHtml(title)}</b>${row.chip == null ? '' : chipHtml(row.chip)}</span><span>${escapedHtml(text)}</span>${words.join('')}`;
  return inquiryId == null
    ? `<li class="journal-item"><div class="journal-row">${html}${link}</div></li>`
    : `<li class="journal-item"><button class="journal-row" data-inquiry-id="${escapedHtml(inquiryId)}" type="button">${html}</button></li>`;
}

export function journalRowsHtml(rows: ReadonlyArray<JournalRow>, shownCount = rows.length): string {
  const [shown, others] = [rows.slice(0, shownCount), rows.slice(shownCount)].map(
    (listed) =>
      `<ul class="journal-rows">${listed.map((row) => journalRowHtml(row)).join('')}</ul>`,
  );
  return rows.length <= shownCount
    ? (shown ?? '')
    : `${shown ?? ''}${foldHtml(moreText(rows.length - shownCount), '', others ?? '')}`;
}

export type JournalChip = { text: string; tone: ChipTone };

export type JournalRow = {
  address?: string;
  chip: JournalChip | null;
  details: ReadonlyArray<readonly [string, string]>;
  inquiryId?: string;
  text: string;
  title: string;
};

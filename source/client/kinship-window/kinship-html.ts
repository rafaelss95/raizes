import type { Slot } from '#source/client/kinship-window/kinship-pair';
import type { KinshipPath } from '#source/client/kinship-window/kinship-path';
import type { PathFigure } from '#source/client/kinship-window/path-figures';
import type { ListSection } from '#source/client/windows/growing-list';
import { isViewer } from '#source/client/app/viewer';
import { family } from '#source/client/family/family-store';
import { monogramHtml } from '#source/client/family/monogram';
import { nameWithSurname } from '#source/client/family/names';
import { comparePeople, isPersonMatch, personRowHtml } from '#source/client/family/people-list';
import { kinNoteHtml } from '#source/client/kinship-window/kin-note';
import { pathLinks } from '#source/client/kinship-window/kinship-path';
import { cousinExplanation, kinshipSentence } from '#source/client/kinship-window/kinship-sentence';
import { pairProofHtml } from '#source/client/kinship-window/pair-proof';
import { FigurePlace, pathFigures } from '#source/client/kinship-window/path-figures';
import { escapedHtml } from '#source/client/page/dom';
import { inRem } from '#source/client/page/text-scale';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';
import { plainSection } from '#source/client/windows/growing-list';

export function peopleToPick(
  search: string,
  hiddenId: string | null,
  chosenId: string | null,
): ReadonlyArray<ListSection> {
  const rows = family()
    .people.toSorted(comparePeople)
    .flatMap(({ id }) =>
      id !== hiddenId && isPersonMatch(id, search)
        ? [
            (): string =>
              `<button class="person-option" type="button" data-person="${id}"${id === chosenId ? ' aria-current="true"' : ''}>${personRowHtml(id)}</button>`,
          ]
        : [],
    );
  return [
    rows.length === 0
      ? plainSection(`<p>${kinshipWindowCopy.nobodyFound}</p>`)
      : { closing: '</div>', opening: '<div class="person-rows" data-rows>', rows },
  ];
}

export function resultHtml(firstId: string, secondId: string, path: KinshipPath): string {
  const sentence = escapedHtml(kinshipSentence(firstId, secondId));
  const returnSentence = escapedHtml(
    cousinExplanation(firstId, secondId) ?? kinshipSentence(secondId, firstId),
  );
  const explanation =
    kinNoteHtml(firstId, secondId) ?? `<p class="return-kinship">${returnSentence}.</p>`;
  return `<div class="result" data-part="result" aria-live="polite"><p class="sentence" data-part="sentence">${sentence}.</p>${explanation}${pathHtml(path)}${pairProofHtml(firstId, secondId, path)}<button class="button" type="button" data-element="copy-kinship">${kinshipWindowCopy.copyText}</button></div>`;
}

export function searchHtml(): string {
  const { search } = kinshipWindowCopy;
  return `<input class="kinship-search" data-element="kinship-search" type="search" placeholder="${search}" aria-label="${search}" autocomplete="off"><div class="person-list" data-element="kinship-people"></div>`;
}

export function slotHtml(slot: Slot, id: string | null, isOpen: boolean): string {
  const start = `<button class="choice${isOpen ? ' opened' : ''}${id == null ? ' empty' : ''}" type="button" data-choose="${slot}" aria-expanded="${isOpen}">`;
  if (id == null) {
    return `${start}<span class="monogram" aria-hidden="true">${kinshipWindowCopy.unknownPerson}</span><b class="choice-name">${kinshipWindowCopy.choosePerson}</b></button>`;
  }
  const name = isViewer(id) ? kinshipWindowCopy.you : nameWithSurname(id);
  return `${start}${monogramHtml(id)}<b class="choice-name">${escapedHtml(name)}</b><small class="choice-change">${kinshipWindowCopy.change}</small></button>`;
}

function figureHtml(figure: PathFigure): string {
  const { fullName, id, kinship, left, name, place, step, top, width } = figure;
  const note = kinship == null ? '' : `<small class="path-kinship">${escapedHtml(kinship)}</small>`;
  const isEndpoint = place === FigurePlace.ENDPOINT;
  return `<button class="figure path-person ${isEndpoint ? 'endpoint' : ''}" data-step="${step}" type="button" data-go-to-person="${id}" title="${escapedHtml(fullName)}" style="left:${inRem(left)};top:${inRem(top)};width:${inRem(width)}">${monogramHtml(id)}<b class="figure-name">${escapedHtml(name)}</b>${note}</button>`;
}

function pathHtml(path: KinshipPath): string {
  const width = String(path.width);
  const strokes = path.strokes.map(
    ({ isReversed, isWeak, line, step }) =>
      `<path class="path-line${isWeak ? ' weak' : ''}" data-reversed="${isReversed}" data-step="${step}" d="${line}" fill="none" stroke="var(--rule)" stroke-width="1.4" stroke-linejoin="round"/>`,
  );
  const figures = pathFigures(path).map((figure) => figureHtml(figure));
  const height = String(path.height);
  const isLong = pathLinks(path.points.map(({ step }) => step)).length > 1;
  const title = isLong ? `<h3 class="path-title">${kinshipWindowCopy.pathTitle}</h3>` : '';
  return `${title}<div class="kinship-path" style="height:${inRem(path.height)}"><svg class="kinship-path-lines" viewBox="0 0 ${width} ${height}" style="width:${inRem(path.width)};height:${inRem(path.height)}" aria-hidden="true">${strokes.join('')}</svg>${figures.join('')}</div>`;
}

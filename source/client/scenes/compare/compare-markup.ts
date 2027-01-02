import type { Disagreement } from '#source/client/family/disagreements';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { MarkedLine } from '#source/client/scenes/compare/compare-lines';
import { personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { iconShape } from '#source/client/icons/icon';
import { escapedHtml } from '#source/client/page/dom';
import { linesOf, plainText } from '#source/client/scenes/compare/compare-lines';
import { documentCardHtml } from '#source/client/scenes/documents/document-cards';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { isJoinedToNext } from '#source/client/scenes/documents/line-joins';
import { changeDocumentText, compareTexts } from '#source/client/texts/compare-texts';
import { disagreementTexts } from '#source/client/texts/disagreements-texts';

export enum CompareView {
  PICTURE = 'picture',
  TEXT = 'text',
}

const ENTER_SHAPE = '<path d="M12 5v14M5 12h14"/>';
const LEAVE_SHAPE = '<path d="M5 12h14"/>';
const CLOSE_SHAPE = iconShape('close');
const BACK_SHAPE = iconShape('back');
const CHANGE_SHAPE = '<path d="M8 9.500l4-4 4 4M8 14.500l4 4 4-4"/>';
const FORWARD_SHAPE = iconShape('forward');
export const COMPARE_TITLE_ID = 'compare-title';
const views = [
  { text: compareTexts.picture, view: CompareView.PICTURE },
  { text: compareTexts.text, view: CompareView.TEXT },
] as const;

export function choiceHtml(familyDocument: FamilyDocument | null): string {
  const title = familyDocument?.title ?? compareTexts.choose;
  const note =
    familyDocument == null
      ? ''
      : `<small class="compare-choice-detail">${escapedHtml(ownerAndYear(familyDocument))}</small>`;
  return `<span class="compare-choice-text"><b class="compare-choice-title">${escapedHtml(title)}</b>${note}</span>${iconHtml(CHANGE_SHAPE)}`;
}

export function choiceName(familyDocument: FamilyDocument | null): string {
  return familyDocument == null ? compareTexts.choose : changeDocumentText(familyDocument.title);
}

export function compareHtml(): string {
  const { close, title } = compareTexts;
  const viewButtons = views.map(
    ({ text, view }) =>
      `<button class="compare-view" data-show-view="${view}" type="button">${text}</button>`,
  );
  return `<div class="compare-head"><h2 class="compare-title" id="${COMPARE_TITLE_ID}">${title}</h2>${roundButtonHtml('data-dismiss data-part="close"', close, CLOSE_SHAPE)}</div><div class="compare-topics" data-element="compare-topics" data-scroll-area hidden></div><div aria-label="${compareTexts.views}" class="compare-views" role="group">${viewButtons.join('')}</div><div class="compare-sides">${sideHtml(0)}${sideHtml(1)}</div><div class="compare-picker" data-element="compare-picker" hidden></div>`;
}

export function linesHtml(familyDocument: FamilyDocument): string {
  const lines = linesOf(familyDocument);
  return lines.length === 0
    ? `<p class="compare-hint">${compareTexts.withoutTranscription}</p>`
    : lines.map((line, index) => lineHtml(line, index, lines[index + 1])).join('');
}

export function pickerHtml(groups: ReadonlyArray<PickerGroup>): string {
  const { back, choose, chooseSearch, nothingFound } = compareTexts;
  const sections = groups.map(
    ({ documents, title }) =>
      `<section class="compare-group" data-picker-group><h3 class="compare-group-title">${escapedHtml(title)}</h3>${documents.map((each) => documentCardHtml(each)).join('')}</section>`,
  );
  return `<div class="compare-head">${roundButtonHtml('data-picker-back', back, BACK_SHAPE)}<h2 class="compare-title">${choose}</h2></div><div class="compare-search"><input aria-label="${chooseSearch}" autocomplete="off" class="compare-search-field start-search" data-element="compare-search" placeholder="${chooseSearch}" type="search"></div><p class="compare-note" data-element="compare-note" role="status"></p><div class="compare-list" data-scroll-area>${sections.join('')}<p data-element="compare-nothing" hidden>${nothingFound}</p></div>`;
}

export function topicsHtml(
  disagreements: ReadonlyArray<Disagreement>,
  chosen: Disagreement | null,
): string {
  return disagreements
    .map((disagreement, index) => {
      const { kind, personId } = disagreement;
      const text = `${disagreementTexts.kinds[kind].of} ${firstName(personOf(personId).id)}`;
      const isChosen = disagreement === chosen;
      return `<button aria-pressed="${String(isChosen)}" class="compare-topic" data-topic="${String(index)}" type="button">${escapedHtml(text)}</button>`;
    })
    .join('');
}

function iconHtml(shape: string): string {
  return `<svg aria-hidden="true" class="compare-icon" viewBox="0 0 24 24">${shape}</svg>`;
}

function lineHtml({ line }: MarkedLine, index: number, next?: MarkedLine): string {
  const text = escapedHtml(plainText(line, next?.line));
  const space = isJoinedToNext(line) ? '' : ' ';
  return `<span class="compare-line" data-line-number="${String(index)}">${text}</span>${space}`;
}

function roundButtonHtml(attribute: string, name: string, shape: string): string {
  return `<button ${attribute} aria-label="${name}" class="compare-round" type="button">${iconHtml(shape)}</button>`;
}

function sideHtml(side: number): string {
  const { closer, farther, nextSheet, previousSheet, says } = compareTexts;
  const part = (name: string): string => `data-element="compare-${name}-${String(side)}"`;
  const zoom = `<div class="compare-zoom">${roundButtonHtml('data-zoom="in"', closer, ENTER_SHAPE)}${roundButtonHtml('data-zoom="out"', farther, LEAVE_SHAPE)}</div>`;
  const sheets = `<div class="compare-sheets" ${part('sheets')} hidden>${roundButtonHtml('data-turn="-1"', previousSheet, BACK_SHAPE)}<span ${part('place')} aria-live="polite"></span>${roundButtonHtml('data-turn="1"', nextSheet, FORWARD_SHAPE)}</div>`;
  const wait = `<button class="compare-wait" ${part('wait')} type="button"><svg aria-hidden="true" class="thumbnail-leaf" viewBox="0 -6 16 12"><use href="#leaf-shape"/></svg><span ${part('status')} role="status"></span></button>`;
  return `<section class="compare-side" ${part('side')}><button class="compare-choice" ${part('choice')} type="button"></button><p class="compare-says" ${part('says')} hidden><span>${says}</span> <b class="compare-reading" ${part('reading')}></b></p><div class="compare-table"><canvas class="compare-canvas" ${part('canvas')} role="img"></canvas>${wait}${zoom}${sheets}</div><div class="compare-text" ${part('text')} data-scroll-area lang="pt"></div></section>`;
}

export type PickerGroup = { documents: ReadonlyArray<FamilyDocument>; title: string };

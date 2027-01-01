import type { DossierChoice, DossierReach } from '#source/client/scenes/dossier/dossier-people';
import { family } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { DossierFormat } from '#source/client/scenes/dossier/dossier-files';
import { dossierCountText, dossierTexts } from '#source/client/texts/dossier-texts';

export const DOSSIER_TITLE_ID = 'dossier-title';
const buttonClasses = {
  [DossierFormat.PDF]: 'button primary',
  [DossierFormat.ZIP]: 'button',
} satisfies Record<DossierFormat, string>;
const CLOSE_SHAPE =
  '<svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SITE_LANGUAGE = 'pt-BR';

export function choicesHtml(choices: ReadonlyArray<DossierChoice>, chosen: DossierReach): string {
  return choices
    .map(({ documents, people, reach, title }) => {
      const count = dossierCountText(people.length, documents.length);
      const mark = reach === chosen ? ' checked' : '';
      return `<label class="dossier-reach field-label"><input${mark} class="dossier-reach-input" name="dossier-reach" type="radio" value="${reach}"><span><b class="dossier-reach-title">${escapedHtml(title)}</b><small class="dossier-reach-detail">${count}</small></span></label>`;
    })
    .join('');
}

export function dossierHtml(personId: string): string {
  const { close, person, reach, title } = dossierTexts;
  const options = family()
    .people.filter(({ isPlaceholder }) => isPlaceholder !== true)
    .toSorted((one, other) => one.name.localeCompare(other.name, SITE_LANGUAGE))
    .map(({ id, name }) => {
      const mark = id === personId ? ' selected' : '';
      return `<option${mark} value="${id}">${escapedHtml(name)}</option>`;
    });
  const formats = Object.values(DossierFormat).map((format) => formatHtml(format));
  return `<div class="dossier-box list-box suggestion-box"><div class="window-head"><h2 class="window-title" id="${DOSSIER_TITLE_ID}">${title}</h2><button aria-label="${close}" class="button button-icon window-close" data-dismiss data-part="close" type="button">${CLOSE_SHAPE}</button></div><div class="window-body" data-scroll-area><div class="dossier-person"><span class="dossier-label" id="dossier-person-label">${person}</span><div class="dossier-select"><select class="ui-select" aria-labelledby="dossier-person-label" data-element="dossier-person" id="dossier-person">${options.join('')}</select></div></div><div class="dossier-reaches"><span class="dossier-label" id="dossier-reach-label">${reach}</span><div aria-labelledby="dossier-reach-label" data-element="dossier-choices" role="radiogroup"></div></div><div class="dossier-formats">${formats.join('')}</div></div></div>`;
}

function formatHtml(format: DossierFormat): string {
  const { create, detail, save, title } = dossierTexts[format];
  const part = (name: string): string => `data-element="dossier-${format}-${name}"`;
  return `<section class="dossier-format" ${part('card')}><h3 class="dossier-format-title">${title}</h3><p class="dossier-text">${detail}</p><p class="dossier-status dossier-text" ${part('status')} role="status"></p><div aria-hidden="true" class="book-progress"><i ${part('progress')}></i></div><button class="${buttonClasses[format]}" data-format="${format}" ${part('create')} type="button">${create}</button><a class="button primary" ${part('save')} data-file hidden>${save}</a></section>`;
}

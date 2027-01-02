import type { AccessOption } from '#source/client/access/access-options';
import { iconHtml } from '#source/client/icons/icon';
import { escapedHtml } from '#source/client/page/dom';

export const FORWARD_ICON = iconHtml('forward', { className: 'access-chevron' });

export function fieldHtml(name: string, label: string, options: string, isHidden = false): string {
  const id = `access-${name}`;
  return `<div class="access-field" data-element="${id}-field"${isHidden ? ' hidden' : ''}><span class="access-label" id="${id}-label">${label}</span><div class="access-select"><select class="ui-select" aria-labelledby="${id}-label" data-element="${id}" id="${id}">${options}</select></div></div>`;
}

export function optionsHtml(options: ReadonlyArray<AccessOption>, chosen: string): string {
  return options
    .map(
      ({ text, value }) =>
        `<option${value === chosen ? ' selected' : ''} value="${escapedHtml(value)}">${escapedHtml(text)}</option>`,
    )
    .join('');
}

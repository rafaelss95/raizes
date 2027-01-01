import { escapedHtml } from '#source/client/page/dom';

export const FORWARD_ICON =
  '<svg aria-hidden="true" class="access-chevron" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="M9 5l7 7-7 7" /></svg>';

export function fieldHtml(name: string, label: string, options: string, isHidden = false): string {
  const id = `access-${name}`;
  return `<div class="access-field" data-element="${id}-field"${isHidden ? ' hidden' : ''}><span class="access-label" id="${id}-label">${label}</span><div class="access-select"><select class="ui-select" aria-labelledby="${id}-label" data-element="${id}" id="${id}">${options}</select></div></div>`;
}

export function optionHtml(value: string, text: string, isSelected: boolean): string {
  return `<option${isSelected ? ' selected' : ''} value="${escapedHtml(value)}">${escapedHtml(text)}</option>`;
}

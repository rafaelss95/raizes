export const HEADERS_PATH = '_headers';
export const GUEST_PAGE_PATH = 'guest/index.html';
export const PLACEHOLDER_ALLOWED = 'allowed';
export const PLACEHOLDER_VARIABLE = 'PLACEHOLDER_PAGE';

export function placeholderProblems(
  hasFamily: boolean,
  isPlaceholderAllowed: boolean,
): ReadonlyArray<string> {
  return hasFamily || isPlaceholderAllowed
    ? []
    : [
        `The family file is missing or still encrypted, so the build would publish the placeholder page. Set ${PLACEHOLDER_VARIABLE}=${PLACEHOLDER_ALLOWED} only for a build that is never deployed`,
      ];
}

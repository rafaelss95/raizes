export function coverSiblings(cover: HTMLElement, isCovering: boolean): void {
  for (const element of cover.parentElement?.children ?? []) {
    if (element === cover) {
      continue;
    }
    element.toggleAttribute('inert', isCovering);
  }
}

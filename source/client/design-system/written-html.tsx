import type { ReactNode } from 'react';
import { createElement, useMemo } from 'react';
import '#source/client/design-system/written-html.css';

const knownTags = new Set([
  'a',
  'b',
  'br',
  'dd',
  'details',
  'div',
  'dl',
  'dt',
  'li',
  'p',
  'span',
  'summary',
  'ul',
]);
const pressedTags = new Set(['a', 'details']);

export function WrittenHtml({ html }: WrittenHtmlProps): ReactNode {
  return useMemo(() => partsOf(new DOMParser().parseFromString(html, 'text/html').body), [html]);
}

function partOf(node: ChildNode, key: number): ReactNode {
  if (!(node instanceof HTMLElement)) {
    return node.textContent;
  }
  const tag = node.localName;
  const className = [node.className, pressedTags.has(tag) ? 'written-press' : '']
    .filter((name) => name.length > 0)
    .join(' ');
  const attributes = { className: className || undefined, key };
  return createElement<WrittenAttributes>(
    knownTags.has(tag) ? tag : 'span',
    node instanceof HTMLAnchorElement
      ? {
          ...attributes,
          href: node.getAttribute('href') ?? undefined,
          rel: 'noopener',
          target: node.getAttribute('target') ?? undefined,
        }
      : attributes,
    ...partsOf(node),
  );
}

function partsOf(element: HTMLElement): ReadonlyArray<ReactNode> {
  return [...element.childNodes].map((node, index) => partOf(node, index));
}

type WrittenAttributes = {
  className?: string | undefined;
  href?: string | undefined;
  key: number;
  rel?: string;
  target?: string | undefined;
};

type WrittenHtmlProps = { html: string };

import type { ReactNode } from 'react';
import { brandDrawing } from '#source/client/design-system/brand-drawing';

export function BrandLogo(): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="header-logo"
      data-element="header-logo"
      focusable="false"
      viewBox="-4 10 2491 1010"
    >
      <g id="brand-tree">
        <g className="trunk" fill="var(--trunk)">
          {brandDrawing.trunk.map((path) => (
            <path d={path} key={path} />
          ))}
        </g>
        <g className="foliage" fill="var(--foliage)">
          {brandDrawing.foliage.map((path) => (
            <path d={path} key={path} />
          ))}
        </g>
      </g>
      <path d={brandDrawing.wordmark} fill="var(--trunk)" />
    </svg>
  );
}

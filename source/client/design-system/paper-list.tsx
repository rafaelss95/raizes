import type { ReactNode } from 'react';
import '#source/client/design-system/paper-list.css';

function PaperLink(props: PaperLinkProps): ReactNode {
  return (
    <a className="paper-link" href={props.address} rel="noopener" target="_blank">
      {props.title}
      <span className="paper-site">{props.site}</span>
    </a>
  );
}

function PaperListRoot({ children, count, title }: PaperListProps): ReactNode {
  return (
    <details className="paper-group" data-part="paper-group">
      <summary className="paper-group-toggle">
        <span>{title}</span>
        {count === 0 ? null : <span className="paper-count">{count}</span>}
      </summary>
      <div className="paper-list">{children}</div>
    </details>
  );
}

function PaperSource(props: PaperSourceProps): ReactNode {
  return (
    <div className="paper-source" data-part="paper-source">
      {props.children}
    </div>
  );
}

export const PaperList = { Link: PaperLink, Root: PaperListRoot, Source: PaperSource } as const;

type PaperLinkProps = { address: string; site: string; title: string };

type PaperListProps = { children: ReactNode; count: number; title: string };

type PaperSourceProps = { children: ReactNode };

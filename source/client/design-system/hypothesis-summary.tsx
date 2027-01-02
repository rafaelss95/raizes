import type { ReactNode } from 'react';

export function HypothesisSummary(props: HypothesisSummaryProps): ReactNode {
  return (
    <div className="hypothesis-summary" data-part="summary">
      <span className="hypothesis-branch">{props.branch}</span>
      <strong className="hypothesis-name">{props.name}</strong>
      <span className="hypothesis-meaning">{props.meaning}</span>
    </div>
  );
}

type HypothesisSummaryProps = { branch: string; meaning: string; name: string };

import type { ReactNode } from 'react';
import '#source/client/design-system/titled-section.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function TitledSection({ children, lead, title }: TitledSectionProps): ReactNode {
  return (
    <section>
      <div className="titled-section">
        <Words className="titled-section-title" tag={WordsTag.HEADING_3}>
          {title}
        </Words>
        {lead == null ? null : (
          <Words className="titled-section-lead" tag={WordsTag.PARAGRAPH}>
            {lead}
          </Words>
        )}
      </div>
      {children}
    </section>
  );
}

type TitledSectionProps = { children: ReactNode; lead?: string | undefined; title: string };

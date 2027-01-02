import type { ReactNode } from 'react';
import { CheckIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/data-table.css';
import '#source/client/design-system/spoken-text.css';

export enum Mark {
  ABSENT = 'absent',
  PARTLY = 'partly',
  YES = 'yes',
}

const markDrawings = {
  [Mark.ABSENT]: null,
  [Mark.PARTLY]: null,
  [Mark.YES]: <CheckIcon size={14} weight={3} />,
} satisfies Record<Mark, ReactNode>;

export function MarkLegend({ marks }: MarkLegendProps): ReactNode {
  return (
    <ul className="mark-legend">
      {marks.map(({ mark, name }) => (
        <li className="mark-legend-item" key={mark}>
          <MarkSign mark={mark} />
          {name}
        </li>
      ))}
    </ul>
  );
}

export function MarkTable({ columns, corner, label, rows }: MarkTableProps): ReactNode {
  return (
    <table aria-label={label} className="data-table" data-look="marks">
      <TableHead columns={[corner, ...columns]} />
      <tbody>
        {rows.map(({ cells, title }) => (
          <tr key={title}>
            <th className="data-table-cell data-table-name" scope="row">
              {title}
            </th>
            {cells.map(({ mark, name }, index) => (
              <td className="data-table-cell" key={columns[index]}>
                <MarkSign mark={mark} />
                <span className="spoken-text">{name}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PairTable({ columns, label, rows }: PairTableProps): ReactNode {
  return (
    <table aria-label={label} className="data-table" data-look="pairs">
      <TableHead columns={columns} />
      <tbody>
        {rows.map(({ key, text, title }) => (
          <tr key={key}>
            <th className="data-table-cell data-table-name" scope="row">
              {title}
            </th>
            <td className="data-table-cell">{text}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MarkSign({ mark }: MarkSignProps): ReactNode {
  return (
    <span aria-hidden="true" className="table-mark" data-mark={mark}>
      {markDrawings[mark]}
    </span>
  );
}

function TableHead({ columns }: TableHeadProps): ReactNode {
  return (
    <thead>
      <tr>
        {columns.map((column) => (
          <th className="data-table-head" key={column} scope="col">
            {column}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export type MarkCell = { mark: Mark; name: string };

type MarkLegendProps = { marks: ReadonlyArray<MarkCell> };

type MarkRow = { cells: ReadonlyArray<MarkCell>; title: string };

type MarkRows = { corner: string; rows: ReadonlyArray<MarkRow> };

type MarkSignProps = { mark: Mark };

type MarkTableProps = MarkRows & TableHeadProps & TableLabel;

type PairRow = { key: string; text: ReactNode; title: ReactNode };

type PairRows = { rows: ReadonlyArray<PairRow> };

type PairTableProps = PairRows & TableHeadProps & TableLabel;

type TableHeadProps = { columns: ReadonlyArray<string> };

type TableLabel = { label: string };

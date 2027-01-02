import type { ReactNode } from 'react';
import '#source/client/design-system/data-table.css';
import '#source/client/design-system/spoken-text.css';

export enum CellTone {
  BEST = 'best',
  USUAL = 'usual',
}

export function GroupedTable({ columns, label, rows }: GroupedTableProps): ReactNode {
  return (
    <table aria-label={label} className="data-table" data-look="grouped">
      <TableHead columns={columns} />
      {rows.map(({ cells, title }) => (
        <tbody key={title}>
          <tr>
            <th className="data-table-group" colSpan={columns.length} scope="rowgroup">
              {title}
            </th>
          </tr>
          <tr>
            {cells.map(({ note, text, tone }, index) => (
              <td className="data-table-cell" data-tone={tone} key={columns[index]}>
                {text}
                {note == null ? null : <span className="spoken-text"> ({note})</span>}
              </td>
            ))}
          </tr>
        </tbody>
      ))}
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

type GroupedRow = { cells: ReadonlyArray<TableCell>; title: string };

type GroupedRows = { rows: ReadonlyArray<GroupedRow> };

type GroupedTableProps = GroupedRows & TableHeadProps & TableLabel;

type PairRow = { key: string; text: ReactNode; title: ReactNode };

type PairRows = { rows: ReadonlyArray<PairRow> };

type PairTableProps = PairRows & TableHeadProps & TableLabel;

type TableCell = { note: string | null; text: string; tone: CellTone };

type TableHeadProps = { columns: ReadonlyArray<string> };

type TableLabel = { label: string };

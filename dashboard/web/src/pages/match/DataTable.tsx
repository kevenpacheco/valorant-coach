import type { ReactNode } from 'react';

export interface Column {
  label: string;
  /** Largura da coluna, com o respiro das células. A última coluna ocupa o resto. */
  width?: string;
}

/**
 * Tabela do desenho da Partida: linhas a 2 px de distância, a primeira do corpo em `surface`, sem bordas.
 * O `border-spacing` soma 2 px nas bordas da tabela e 2 px extras entre o cabeçalho e o corpo; a margem
 * negativa e o `pb-1.5` do cabeçalho compensam, para a altura bater com o desenho.
 */
export function DataTable({ caption, columns, rows }: { caption: string; columns: Column[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="-my-0.5 w-full min-w-[480px] table-fixed border-separate border-spacing-x-0 border-spacing-y-0.5 text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map(({ label, width }) => (
              <th
                key={label}
                scope="col"
                style={width ? { width } : undefined}
                className="pt-2 pb-1.5 pr-4 text-xs font-semibold uppercase leading-[17px] tracking-wider text-muted first:pl-3 last:pr-3"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, row) => (
            <tr key={row} className="odd:bg-surface">
              {cells.map((cell, column) => (
                <td key={columns[column]!.label} className="py-2 pr-4 leading-[19px] first:pl-3 last:pr-3">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

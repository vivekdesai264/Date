"use client";

import React from "react";

export interface TableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = "No matching records for the active filters.",
}: {
  columns: readonly TableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] p-6 text-center text-sm text-[var(--p-slate)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)]">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--p-sky-border)] bg-[var(--p-paper)]">
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-xs font-bold uppercase tracking-[0.06em] text-[var(--p-slate)]"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--p-mist)]">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="hover:bg-[var(--p-paper)]">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 align-middle text-[var(--p-ink)]">
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

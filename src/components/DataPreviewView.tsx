import React, { useMemo, useState } from 'react';
import type { DatasetProfile } from '../types/analysis';

interface DataPreviewViewProps {
  profile: DatasetProfile;
}

const PAGE_SIZE = 15;

export function DataPreviewView({ profile }: DataPreviewViewProps) {
  const [page, setPage] = useState(0);
  const rows = profile.previewRows;
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));

  const currentRows = useMemo(() => {
    const start = page * PAGE_SIZE;
    return rows.slice(start, start + PAGE_SIZE);
  }, [rows, page]);

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Dataset Row Preview
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Showing first {rows.length} of {profile.rowCount.toLocaleString()} rows across{' '}
            {profile.columnCount} columns
          </p>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1.5 border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Previous
            </button>
            <span className="font-mono text-slate-600 tabular-nums px-1">
              {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-3 py-1.5 border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Next
            </button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <th className="py-2.5 px-4 font-mono text-slate-400 w-12 text-right">#</th>
              {profile.columns.map((col) => (
                <th key={col.name} className="py-2.5 px-3 font-mono whitespace-nowrap">
                  {col.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {currentRows.map((row, rIdx) => {
              const absoluteRowNum = page * PAGE_SIZE + rIdx + 1;
              return (
                <tr key={absoluteRowNum} className="hover:bg-slate-50/70">
                  <td className="py-2 px-4 font-mono text-slate-400 text-right tabular-nums">
                    {absoluteRowNum}
                  </td>
                  {profile.columns.map((col) => {
                    const val = row[col.name];
                    const isNumeric = col.inferredType.startsWith('Numeric');
                    return (
                      <td
                        key={col.name}
                        className={`py-2 px-3 max-w-[240px] truncate font-mono ${
                          isNumeric ? 'text-right tabular-nums' : 'text-left'
                        } ${val === null ? 'text-slate-400 italic' : 'text-slate-800'}`}
                        title={val === null ? 'Missing / Null' : String(val)}
                      >
                        {val === null ? 'null' : String(val)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ColumnProfile, DatasetProfile } from '../types/analysis';

interface ColumnProfilerViewProps {
  profile: DatasetProfile;
}

type TypeFilter = 'all' | 'numeric' | 'categorical' | 'datetime' | 'other';

function matchesFilter(col: ColumnProfile, filter: TypeFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'numeric') return col.inferredType.startsWith('Numeric');
  if (filter === 'categorical')
    return col.inferredType === 'Categorical' || col.inferredType === 'Boolean';
  if (filter === 'datetime') return col.inferredType === 'DateTime';
  return (
    col.inferredType === 'Identifier / Key' ||
    col.inferredType === 'Free Text' ||
    col.inferredType === 'Empty'
  );
}

function summarizeColumnStats(col: ColumnProfile): string {
  if (col.numericStats) {
    return `Min ${col.numericStats.min} · Med ${col.numericStats.median} · Max ${col.numericStats.max}`;
  }
  if (col.dateStats) {
    return `${col.dateStats.earliest} to ${col.dateStats.latest} (${col.dateStats.spanDays}d)`;
  }
  if (col.categoricalStats && col.categoricalStats.topValues.length > 0) {
    const top = col.categoricalStats.topValues[0];
    return `Top: "${top.value}" (${top.percentage}%)`;
  }
  return 'No non-null values';
}

export function ColumnProfilerView({ profile }: ColumnProfilerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [selectedColumnName, setSelectedColumnName] = useState<string>(
    profile.columns[0]?.name ?? ''
  );

  const filteredColumns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profile.columns.filter((col) => {
      if (!matchesFilter(col, typeFilter)) return false;
      if (!q) return true;
      return (
        col.name.toLowerCase().includes(q) ||
        col.inferredType.toLowerCase().includes(q) ||
        col.qualityFlags.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [profile.columns, searchQuery, typeFilter]);

  const selectedColumn = useMemo(() => {
    return (
      profile.columns.find((c) => c.name === selectedColumnName) ??
      filteredColumns[0] ??
      profile.columns[0]
    );
  }, [profile.columns, filteredColumns, selectedColumnName]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter columns by name, type, or flag..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'numeric', label: 'Numeric' },
              { id: 'categorical', label: 'Categorical' },
              { id: 'datetime', label: 'DateTime' },
              { id: 'other', label: 'ID / Text' },
            ] as { id: TypeFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Column Schema & Characteristics
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              Showing {filteredColumns.length} of {profile.columnCount}
            </span>
          </div>

          {filteredColumns.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              No columns match your search or type filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Column</th>
                    <th className="py-2.5 px-3">Inferred Type</th>
                    <th className="py-2.5 px-3 text-right">Missing</th>
                    <th className="py-2.5 px-3 text-right">Unique</th>
                    <th className="py-2.5 px-4">Distribution Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredColumns.map((col) => {
                    const isSelected = selectedColumn?.name === col.name;
                    return (
                      <tr
                        key={col.name}
                        onClick={() => setSelectedColumnName(col.name)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-mono font-medium text-slate-900">{col.name}</div>
                          {col.qualityFlags.length > 0 && (
                            <div className="text-[11px] text-amber-700 mt-0.5">
                              {col.qualityFlags.join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {col.inferredType}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          <span
                            className={
                              col.missingPercentage >= 20
                                ? 'text-red-700 font-medium'
                                : col.missingPercentage > 0
                                ? 'text-amber-700'
                                : 'text-slate-600'
                            }
                          >
                            {col.missingPercentage}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {col.uniqueCount.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 font-mono text-[11px]">
                          {summarizeColumnStats(col)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedColumn && (
          <aside className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="pb-4 border-b border-slate-100">
              <div className="text-xs text-slate-500">Column Inspector</div>
              <h3 className="font-mono text-base font-semibold text-slate-900 mt-0.5 break-all">
                {selectedColumn.name}
              </h3>
              <div className="mt-1 text-xs text-slate-600">
                {selectedColumn.inferredType}
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">
                  {selectedColumn.nonNullCount.toLocaleString()} valid
                </span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">
                  {selectedColumn.missingCount.toLocaleString()} missing
                </span>
              </div>
            </div>

            {selectedColumn.numericStats && (
              <div className="py-4 border-b border-slate-100">
                <h4 className="text-xs font-semibold text-slate-500 mb-3">
                  Numeric Distribution
                </h4>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Minimum</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.numericStats.min}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Maximum</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.numericStats.max}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Mean</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.numericStats.mean}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Median (Q2)</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.numericStats.median}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Q1 (25th)</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.numericStats.q1}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Q3 (75th)</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.numericStats.q3}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Std Dev</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.numericStats.stdDev}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">IQR Outliers</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.numericStats.outlierCount}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {selectedColumn.categoricalStats &&
              selectedColumn.categoricalStats.topValues.length > 0 && (
                <div className="py-4 border-b border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-500 mb-3">
                    Top Frequent Values
                  </h4>
                  <div className="space-y-2.5">
                    {selectedColumn.categoricalStats.topValues.map((item) => (
                      <div key={item.value} className="text-xs">
                        <div className="flex justify-between gap-2 mb-1">
                          <span className="font-mono text-slate-800 truncate">{item.value}</span>
                          <span className="font-mono text-slate-500 tabular-nums shrink-0">
                            {item.count} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${Math.min(100, item.percentage)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {selectedColumn.dateStats && (
              <div className="py-4 border-b border-slate-100">
                <h4 className="text-xs font-semibold text-slate-500 mb-2">Temporal Range</h4>
                <dl className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Earliest</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.dateStats.earliest}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Latest</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.dateStats.latest}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Total Span</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedColumn.dateStats.spanDays.toLocaleString()} days
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            <div className="pt-4">
              <h4 className="text-xs font-semibold text-slate-500 mb-2">Sample Values</h4>
              <div className="space-y-1">
                {selectedColumn.sampleValues.length === 0 ? (
                  <p className="text-xs text-slate-400">All values missing</p>
                ) : (
                  selectedColumn.sampleValues.map((val, idx) => (
                    <div
                      key={`${val}-${idx}`}
                      className="font-mono text-xs text-slate-700 bg-slate-50 px-2.5 py-1 rounded truncate"
                    >
                      {val}
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

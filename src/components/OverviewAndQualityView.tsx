import React from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle2 } from 'lucide-react';
import type {
  ColumnSemanticType,
  DatasetProfile,
  GeminiAnalysisResult,
  QualitySeverity,
} from '../types/analysis';

interface OverviewAndQualityViewProps {
  profile: DatasetProfile;
  analysis: GeminiAnalysisResult | null;
  isAnalyzing: boolean;
  analysisError: string | null;
  onRetryAnalysis: () => void;
  onGoToAdvisor: () => void;
}

const TYPE_COLOR_MAP: Record<ColumnSemanticType, string> = {
  'Numeric (Continuous)': 'bg-blue-600',
  'Numeric (Discrete)': 'bg-sky-500',
  Categorical: 'bg-indigo-500',
  DateTime: 'bg-teal-600',
  Boolean: 'bg-emerald-600',
  'Identifier / Key': 'bg-slate-400',
  'Free Text': 'bg-amber-500',
  Empty: 'bg-red-500',
};

function SeverityIndicator({ severity }: { severity: QualitySeverity }) {
  if (severity === 'Critical') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        Critical
      </span>
    );
  }
  if (severity === 'Warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        Warning
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Info className="w-3.5 h-3.5 shrink-0" />
      Info
    </span>
  );
}

export function OverviewAndQualityView({
  profile,
  analysis,
  isAnalyzing,
  analysisError,
  onRetryAnalysis,
  onGoToAdvisor,
}: OverviewAndQualityViewProps) {
  const activeTypes = (Object.entries(profile.typeBreakdown) as [ColumnSemanticType, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const columnsWithMissing = profile.columns
    .filter((c) => c.missingCount > 0)
    .sort((a, b) => b.missingPercentage - a.missingPercentage);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Total Observations</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.rowCount.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.fileFormat}
            {profile.sheetName ? ` · ${profile.sheetName}` : ''}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Total Variables</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.columnCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {activeTypes.length} semantic type{activeTypes.length === 1 ? '' : 's'} detected
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Missing Values</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.overallMissingPercentage}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.totalMissingCells.toLocaleString()} empty cells across {columnsWithMissing.length} col
            {columnsWithMissing.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Duplicate Records</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.duplicateRowCount.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.qualityIssues.length} automated quality flag
            {profile.qualityIssues.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Column Type Composition
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {profile.columnCount} total columns profiled
          </span>
        </div>

        <div className="h-3 w-full rounded-md overflow-hidden flex bg-slate-100">
          {activeTypes.map(([type, count]) => {
            const pct = (count / Math.max(profile.columnCount, 1)) * 100;
            return (
              <div
                key={type}
                style={{ width: `${pct}%` }}
                title={`${type}: ${count} column(s)`}
                className={`${TYPE_COLOR_MAP[type]} border-r border-white last:border-r-0`}
              />
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {activeTypes.map(([type, count]) => (
            <div key={type} className="flex items-center justify-between text-xs py-1">
              <span className="flex items-center gap-2 text-slate-700 truncate">
                <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${TYPE_COLOR_MAP[type]}`} />
                <span className="truncate">{type}</span>
              </span>
              <span className="font-mono font-medium text-slate-900 tabular-nums ml-2">
                {count}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Data Quality & Missing Value Audit
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Deterministic checks across missingness, duplicates, constant columns, and statistical outliers
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {profile.qualityIssues.length} finding{profile.qualityIssues.length === 1 ? '' : 's'}
          </span>
        </div>

        {profile.qualityIssues.length === 0 ? (
          <div className="px-6 py-8 flex items-center gap-3 text-sm text-emerald-700">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              No critical data quality anomalies detected. All columns have complete values and non-zero variance.
            </span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-6 whitespace-nowrap">Severity</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Scope</th>
                  <th className="py-2.5 px-4">Finding</th>
                  <th className="py-2.5 px-6">Recommended Remediation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {profile.qualityIssues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-6 align-top">
                      <SeverityIndicator severity={issue.severity} />
                    </td>
                    <td className="py-3 px-4 align-top font-mono text-xs text-slate-700 whitespace-nowrap">
                      {issue.scope}
                    </td>
                    <td className="py-3 px-4 align-top">
                      <div className="font-medium text-slate-900">{issue.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{issue.detail}</div>
                    </td>
                    <td className="py-3 px-6 align-top text-xs text-slate-700 leading-relaxed">
                      {issue.suggestedAction}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {analysis && (
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                AI Domain Assessment & Preprocessing Roadmap
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Generated dynamically for {profile.fileName}
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToAdvisor}
              className="px-3.5 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              View Full ML & Algorithm Plan
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Domain Summary</h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {analysis.datasetDomainSummary}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Structural Readiness</h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {analysis.structureAssessment}
              </p>
            </div>
          </div>

          {analysis.preprocessingPlan.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-500 mb-3">
                Prioritized Preprocessing Steps
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-2 pr-4">Priority</th>
                      <th className="py-2 pr-4">Target</th>
                      <th className="py-2 pr-4">Issue</th>
                      <th className="py-2">Action Required</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {analysis.preprocessingPlan.map((step, i) => (
                      <tr key={`${step.target}-${i}`}>
                        <td className="py-2.5 pr-4 font-medium whitespace-nowrap">
                          <span
                            className={
                              step.priority === 'High'
                                ? 'text-red-700'
                                : step.priority === 'Medium'
                                ? 'text-amber-700'
                                : 'text-slate-600'
                            }
                          >
                            {step.priority}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-800 whitespace-nowrap">
                          {step.target}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-700">{step.issue}</td>
                        <td className="py-2.5 text-slate-600 leading-relaxed">
                          {step.recommendation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {!analysis && isAnalyzing && (
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="text-sm font-medium text-slate-900 mb-1">
            Running Gemini AI analysis for {profile.fileName}...
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Analyzing column summary, missingness, and 5 sample rows.
          </p>
          <div className="h-3 w-full bg-slate-100 rounded mb-2 animate-pulse" />
          <div className="h-3 w-4/5 bg-slate-100 rounded animate-pulse" />
        </section>
      )}

      {!analysis && !isAnalyzing && analysisError && (
        <section
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red-900">
                Gemini Analysis Error
              </h3>
              <p className="text-sm text-red-800 mt-0.5 break-words">{analysisError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryAnalysis}
            className="px-3.5 py-1.5 text-xs font-medium text-red-900 bg-white border border-red-300 rounded-md hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
          >
            Retry Analysis
          </button>
        </section>
      )}
    </div>
  );
}

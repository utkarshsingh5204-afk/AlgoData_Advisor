import React, { useState } from 'react';
import { RefreshCw, Award, AlertCircle } from 'lucide-react';
import type { DatasetProfile, GeminiAnalysisResult } from '../types/analysis';

interface RecommendationsViewProps {
  profile: DatasetProfile;
  analysis: GeminiAnalysisResult | null;
  isAnalyzing: boolean;
  error: string | null;
  businessContext: string;
  onBusinessContextChange: (val: string) => void;
  onRunAnalysis: () => void;
}

export function RecommendationsView({
  profile,
  analysis,
  isAnalyzing,
  error,
  businessContext,
  onBusinessContextChange,
  onRunAnalysis,
}: RecommendationsViewProps) {
  const [selectedObjectiveIdx, setSelectedObjectiveIdx] = useState(0);

  const safeIdx =
    analysis && selectedObjectiveIdx < analysis.analyticalObjectives.length
      ? selectedObjectiveIdx
      : 0;
  const activeObjective = analysis?.analyticalObjectives[safeIdx];

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1">
            <label
              htmlFor="advisor-business-context"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Business Objective / Focus Area (Optional)
            </label>
            <input
              id="advisor-business-context"
              type="text"
              value={businessContext}
              onChange={(e) => onBusinessContextChange(e.target.value)}
              placeholder="Refine the Gemini recommendations for a specific business goal..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onRunAnalysis}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
            {isAnalyzing
              ? 'Generating Analysis...'
              : analysis
              ? 'Re-analyze Dataset'
              : 'Generate Recommendations'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red-900">
                Gemini Analysis Failed
              </h3>
              <p className="text-sm text-red-800 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRunAnalysis}
            className="px-3.5 py-1.5 text-xs font-medium text-red-900 bg-white border border-red-300 rounded-md hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
          >
            Retry Analysis
          </button>
        </div>
      )}

      {isAnalyzing && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="text-sm font-medium text-slate-900 mb-1">
              Generating dynamic recommendations for {profile.fileName}...
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Inspecting {profile.columnCount} columns and ranking candidate ML algorithms and statistical techniques.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-24 bg-slate-50 border border-slate-200 rounded-lg animate-pulse" />
              <div className="h-24 bg-slate-50 border border-slate-200 rounded-lg animate-pulse" />
              <div className="h-24 bg-slate-50 border border-slate-200 rounded-lg animate-pulse" />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="h-5 w-48 bg-slate-200 rounded mb-4 animate-pulse" />
            <div className="space-y-3">
              <div className="h-12 bg-slate-50 rounded animate-pulse" />
              <div className="h-12 bg-slate-50 rounded animate-pulse" />
              <div className="h-12 bg-slate-50 rounded animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {!isAnalyzing && !analysis && !error && (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Ready to Analyze {profile.fileName}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 max-w-lg mx-auto">
            Run dynamic Gemini analysis to identify analytical objectives, target and input
            variables, ranked machine learning algorithms, and statistical methods.
          </p>
          <button
            type="button"
            onClick={onRunAnalysis}
            className="mt-5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            Generate Recommendations
          </button>
        </div>
      )}

      {!isAnalyzing && analysis && (
        <>
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Analytical Objectives & Target Formulation
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {analysis.analyticalObjectives.length} viable objective
                {analysis.analyticalObjectives.length === 1 ? '' : 's'} identified
              </span>
            </div>

            {analysis.analyticalObjectives.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
                {analysis.analyticalObjectives.map((obj, idx) => (
                  <button
                    key={`${obj.objectiveTitle}-${idx}`}
                    type="button"
                    onClick={() => setSelectedObjectiveIdx(idx)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors truncate max-w-[260px] ${
                      safeIdx === idx
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title={obj.objectiveTitle}
                  >
                    {idx + 1}. {obj.objectiveTitle}
                  </button>
                ))}
              </div>
            )}

            {activeObjective && (
              <div className="mt-6 space-y-6">
                <div>
                  <div className="text-xs text-slate-500">
                    {activeObjective.problemCategory}
                    <span aria-hidden="true"> · </span>
                    <span>Target: </span>
                    <span className="font-mono text-slate-900 font-medium">
                      {activeObjective.targetVariable}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                    {activeObjective.objectiveTitle}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                    {activeObjective.objectiveRationale}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 border-y border-slate-100 text-xs">
                  <div>
                    <div className="font-semibold text-slate-600 mb-1.5">
                      Recommended Input Variables ({activeObjective.inputVariables.length})
                    </div>
                    <p className="font-mono text-slate-800 leading-relaxed">
                      {activeObjective.inputVariables.join(', ') || 'None specified'}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-600 mb-1.5">
                      Excluded Variables ({activeObjective.excludedVariables.length})
                    </div>
                    <p className="font-mono text-slate-600 leading-relaxed">
                      {activeObjective.excludedVariables.join(', ') || 'None'}
                    </p>
                  </div>
                </div>

                <div className="bg-blue-50/50 border border-blue-200 rounded-lg p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                    <Award className="w-4 h-4 shrink-0" />
                    <span>Best-Suited Algorithm for This Objective</span>
                  </div>
                  <div className="mt-1.5 font-display text-base font-semibold text-slate-900">
                    {activeObjective.bestSuitedAlgorithm}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    {activeObjective.bestAlgorithmJustification}
                  </p>
                </div>

                <div>
                  <h4 className="font-display text-sm font-semibold text-slate-900 mb-3">
                    Ranked Algorithm Candidates
                  </h4>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                    {activeObjective.rankedAlgorithms
                      .slice()
                      .sort((a, b) => a.rank - b.rank)
                      .map((alg) => (
                        <div key={`${alg.rank}-${alg.algorithmName}`} className="p-4 bg-white">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2.5">
                              <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                                #{alg.rank}
                              </span>
                              <span className="font-display text-sm font-semibold text-slate-900">
                                {alg.algorithmName}
                              </span>
                            </div>
                            <span className="text-xs text-slate-500">{alg.family}</span>
                          </div>

                          <p className="mt-2 text-xs text-slate-700 leading-relaxed">
                            {alg.fitRationale}
                          </p>

                          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div>
                              <span className="font-medium text-emerald-700">Strengths: </span>
                              <span className="text-slate-600">
                                {alg.strengthsForDataset.join(' · ')}
                              </span>
                            </div>
                            <div>
                              <span className="font-medium text-amber-700">
                                Requirements & Caveats:{' '}
                              </span>
                              <span className="text-slate-600">
                                {alg.caveatsAndRequirements.join(' · ')}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recommended Statistical & Analytical Techniques
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Diagnostic tests, hypothesis checks, and exploratory analyses tailored to your columns
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-6">Technique</th>
                    <th className="py-2.5 px-4">Target Columns</th>
                    <th className="py-2.5 px-4">Purpose</th>
                    <th className="py-2.5 px-6">Expected Insight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {analysis.statisticalTechniques.map((tech, i) => (
                    <tr key={`${tech.techniqueName}-${i}`} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 align-top font-semibold text-slate-900 whitespace-nowrap">
                        {tech.techniqueName}
                      </td>
                      <td className="py-3 px-4 align-top font-mono text-slate-700">
                        {tech.applicableColumns.join(', ')}
                      </td>
                      <td className="py-3 px-4 align-top text-slate-700 leading-relaxed">
                        {tech.purpose}
                      </td>
                      <td className="py-3 px-6 align-top text-slate-600 leading-relaxed">
                        {tech.expectedInsight}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 pb-4 border-b border-slate-100">
              Business Applications, Expected Outcomes & Limitations
            </h2>

            <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-3">
                  Business Applications
                </h3>
                <div className="space-y-4">
                  {analysis.businessImpact.businessApplications.map((app, i) => (
                    <div key={`${app.useCase}-${i}`} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                      <div className="text-sm font-semibold text-slate-900">{app.useCase}</div>
                      <div className="text-xs text-blue-700 mt-0.5">{app.stakeholder}</div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {app.decisionSupported}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-3">
                  Expected Outcomes
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                  {analysis.businessImpact.expectedOutcomes.map((outcome, i) => (
                    <li key={i} className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                      {outcome}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-3">
                  Limitations & Analytical Risks
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                  {analysis.businessImpact.limitationsAndRisks.map((risk, i) => (
                    <li key={i} className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                      {risk}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

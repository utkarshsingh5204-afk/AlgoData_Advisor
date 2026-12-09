import React, { useRef, useState } from 'react';
import {
  BarChart3,
  Columns3,
  Download,
  FileSpreadsheet,
  Sparkles,
  Table2,
  Upload,
} from 'lucide-react';
import { ColumnProfilerView } from './components/ColumnProfilerView';
import { DataPreviewView } from './components/DataPreviewView';
import { OverviewAndQualityView } from './components/OverviewAndQualityView';
import { RecommendationsView } from './components/RecommendationsView';
import { UploadWorkspace } from './components/UploadWorkspace';
import type { DatasetProfile, GeminiAnalysisResult } from './types/analysis';
import { parseCsvText, parseDatasetFile, parseExcelFile } from './utils/datasetProfiler';
import { buildMarkdownReport } from './utils/exportReport';
import type { SampleDatasetDescriptor } from './utils/sampleDatasets';

type WorkspaceView = 'overview' | 'columns' | 'preview' | 'advisor';

export default function App() {
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [analysis, setAnalysis] = useState<GeminiAnalysisResult | null>(null);
  const [activeView, setActiveView] = useState<WorkspaceView>('overview');
  const [businessContext, setBusinessContext] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const headerFileInputRef = useRef<HTMLInputElement>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);

  const runGeminiAnalysis = async (
    targetProfile: DatasetProfile,
    contextOverride?: string
  ) => {
    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort('timeout'), 75000);

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const compactSummary = {
        fileName: targetProfile.fileName,
        fileFormat: targetProfile.fileFormat,
        sheetName: targetProfile.sheetName,
        rowCount: targetProfile.rowCount,
        columnCount: targetProfile.columnCount,
        duplicateRowCount: targetProfile.duplicateRowCount,
        totalMissingCells: targetProfile.totalMissingCells,
        overallMissingPercentage: targetProfile.overallMissingPercentage,
        typeBreakdown: targetProfile.typeBreakdown,
        columns: targetProfile.columns.map((col) => ({
          name: col.name,
          inferredType: col.inferredType,
          nonNullCount: col.nonNullCount,
          missingCount: col.missingCount,
          missingPercentage: col.missingPercentage,
          uniqueCount: col.uniqueCount,
          uniquenessRatio: col.uniquenessRatio,
          qualityFlags: col.qualityFlags,
          numericStats: col.numericStats,
          categoricalStats: col.categoricalStats,
          dateStats: col.dateStats,
        })),
        qualityIssues: targetProfile.qualityIssues,
        sampleRows: targetProfile.sampleRows.slice(0, 5),
      };

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          profile: compactSummary,
          businessContext: contextOverride ?? businessContext,
        }),
      });

      const rawText = await response.text();
      let data: Record<string, unknown> | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          throw new Error(
            response.ok
              ? `Server returned invalid JSON: ${rawText.slice(0, 200)}`
              : `HTTP ${response.status}: ${rawText.slice(0, 250)}`
          );
        }
      }

      if (!response.ok) {
        const serverError =
          data && typeof data.error === 'string' && data.error.trim()
            ? data.error
            : `HTTP ${response.status} ${response.statusText}`;
        throw new Error(serverError);
      }

      if (!data) {
        throw new Error('Server returned an empty response.');
      }

      setAnalysis(data as unknown as GeminiAnalysisResult);
    } catch (err) {
      if (controller.signal.aborted) {
        if (controller.signal.reason === 'timeout') {
          setAnalysisError('Analysis timed out after 75 seconds. Please click Retry Analysis.');
        }
        return;
      }
      const message =
        err instanceof Error ? err.message : String(err);
      setAnalysisError(message);
    } finally {
      window.clearTimeout(timeoutId);
      if (analyzeAbortRef.current === controller) {
        setIsAnalyzing(false);
      }
    }
  };

  const handleFileSelected = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    setAnalysisError(null);

    try {
      const parsedProfile = await parseDatasetFile(file);
      setActiveFile(file);
      setProfile(parsedProfile);
      setAnalysis(null);
      setActiveView('overview');
      setIsParsing(false);
      void runGeminiAnalysis(parsedProfile);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to parse the uploaded file.';
      setParseError(message);
      setIsParsing(false);
    }
  };

  const handleSheetChange = async (sheetName: string) => {
    if (!activeFile) return;
    setIsParsing(true);
    setParseError(null);
    setAnalysisError(null);

    try {
      const parsedProfile = await parseExcelFile(activeFile, sheetName);
      setProfile(parsedProfile);
      setAnalysis(null);
      setIsParsing(false);
      void runGeminiAnalysis(parsedProfile);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to read selected Excel sheet.';
      setParseError(message);
      setIsParsing(false);
    }
  };

  const handleSampleSelected = (sample: SampleDatasetDescriptor) => {
    setIsParsing(true);
    setParseError(null);
    setAnalysisError(null);

    try {
      const parsedProfile = parseCsvText(sample.csv, sample.fileName);
      setActiveFile(null);
      setProfile(parsedProfile);
      setAnalysis(null);
      setActiveView('overview');
      setIsParsing(false);
      void runGeminiAnalysis(parsedProfile);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load sample dataset.';
      setParseError(message);
      setIsParsing(false);
    }
  };

  const handleExportReport = () => {
    if (!profile) return;
    const markdown = buildMarkdownReport(profile, analysis);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${profile.fileName.replace(/\.[^.]+$/, '')}_ml_report.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    analyzeAbortRef.current?.abort();
    setIsAnalyzing(false);
    setActiveFile(null);
    setProfile(null);
    setAnalysis(null);
    setParseError(null);
    setAnalysisError(null);
    setActiveView('overview');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 h-14 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={handleReset}
          className="font-display text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          AlgoData Advisor
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {profile ? (
            <>
              <button
                type="button"
                onClick={() => setActiveView('overview')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'overview'
                    ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                    : 'hover:text-slate-900'
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setActiveView('columns')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'columns'
                    ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                    : 'hover:text-slate-900'
                }`}
              >
                Columns
              </button>
              <button
                type="button"
                onClick={() => setActiveView('preview')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'preview'
                    ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                    : 'hover:text-slate-900'
                }`}
              >
                Data Preview
              </button>
              <button
                type="button"
                onClick={() => setActiveView('advisor')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'advisor'
                    ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                    : 'hover:text-slate-900'
                }`}
              >
                ML Advisor
              </button>
            </>
          ) : (
            <span className="text-slate-500 whitespace-nowrap shrink-0">
              AI-powered algorithm recommendations for any dataset.
            </span>
          )}
        </nav>

        <div className="flex items-center shrink-0">
          <input
            ref={headerFileInputRef}
            type="file"
            accept=".csv,.tsv,.xlsx,.xls,.ods"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileSelected(f);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => headerFileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            Upload Dataset
          </button>
        </div>
      </header>

      {!profile ? (
        <main className="flex-1">
          <UploadWorkspace
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
            businessContext={businessContext}
            onBusinessContextChange={setBusinessContext}
            isParsing={isParsing}
            errorMessage={parseError}
          />
        </main>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row max-w-[1440px] w-full mx-auto">
          <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white px-5 py-5 space-y-6">
            <div>
              <div className="text-xs font-medium text-slate-500">Active Dataset</div>
              <div className="mt-1.5 flex items-start gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div
                    className="font-mono text-xs font-semibold text-slate-900 truncate"
                    title={profile.fileName}
                  >
                    {profile.fileName}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {profile.rowCount.toLocaleString()} rows · {profile.columnCount} cols
                  </div>
                </div>
              </div>

              {profile.availableSheets && profile.availableSheets.length > 1 && (
                <div className="mt-4">
                  <label
                    htmlFor="excel-sheet-select"
                    className="block text-xs font-medium text-slate-500 mb-1"
                  >
                    Workbook Sheet
                  </label>
                  <select
                    id="excel-sheet-select"
                    value={profile.sheetName}
                    onChange={(e) => void handleSheetChange(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                  >
                    {profile.availableSheets.map((sheet) => (
                      <option key={sheet} value={sheet}>
                        {sheet}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setActiveView('overview')}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'overview'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                Overview & Quality
              </button>
              <button
                type="button"
                onClick={() => setActiveView('columns')}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'columns'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Columns3 className="w-4 h-4 shrink-0" />
                Column Profiler
              </button>
              <button
                type="button"
                onClick={() => setActiveView('preview')}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'preview'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-4 h-4 shrink-0" />
                Data Preview
              </button>
              <button
                type="button"
                onClick={() => setActiveView('advisor')}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'advisor'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                ML & AI Advisor
              </button>
            </nav>

            <div className="hidden lg:block pt-4 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={handleExportReport}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                Export Markdown Report
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="w-full px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors whitespace-nowrap"
              >
                Change Dataset
              </button>
            </div>
          </aside>

          <main className="flex-1 min-w-0 p-6 lg:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">
                  {profile.fileName}
                  {profile.sheetName ? ` / ${profile.sheetName}` : ''}
                </div>
                <h1 className="font-display text-xl font-semibold text-slate-900 mt-0.5">
                  {activeView === 'overview' && 'Dataset Overview & Data Quality'}
                  {activeView === 'columns' && 'Column Schema & Statistical Profile'}
                  {activeView === 'preview' && 'Tabular Data Preview'}
                  {activeView === 'advisor' && 'Machine Learning & Analytical Recommendations'}
                </h1>
              </div>

              <div className="flex items-center gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={handleExportReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  Export
                </button>
              </div>
            </div>

            {activeView === 'overview' && (
              <OverviewAndQualityView
                profile={profile}
                analysis={analysis}
                isAnalyzing={isAnalyzing}
                analysisError={analysisError}
                onRetryAnalysis={() => void runGeminiAnalysis(profile)}
                onGoToAdvisor={() => setActiveView('advisor')}
              />
            )}
            {activeView === 'columns' && <ColumnProfilerView profile={profile} />}
            {activeView === 'preview' && <DataPreviewView profile={profile} />}
            {activeView === 'advisor' && (
              <RecommendationsView
                profile={profile}
                analysis={analysis}
                isAnalyzing={isAnalyzing}
                error={analysisError}
                businessContext={businessContext}
                onBusinessContextChange={setBusinessContext}
                onRunAnalysis={() => void runGeminiAnalysis(profile)}
              />
            )}
          </main>
        </div>
      )}
    </div>
  );
}

import React, { useRef, useState } from 'react';
import { FileSpreadsheet, Upload, ArrowRight, Database } from 'lucide-react';
import { SAMPLE_DATASETS, type SampleDatasetDescriptor } from '../utils/sampleDatasets';

interface UploadWorkspaceProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SampleDatasetDescriptor) => void;
  businessContext: string;
  onBusinessContextChange: (val: string) => void;
  isParsing: boolean;
  errorMessage: string | null;
}

export function UploadWorkspace({
  onFileSelected,
  onSampleSelected,
  businessContext,
  onBusinessContextChange,
  isParsing,
  errorMessage,
}: UploadWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-sm font-medium text-blue-600 mb-2">
          AI-powered algorithm recommendations for any dataset.
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
          Examine any dataset and discover the right machine learning approach
        </h1>
        <p className="mt-3 text-base text-slate-600 leading-relaxed">
          Upload a CSV or Excel spreadsheet to inspect column types, missingness, and data quality
          issues automatically, then generate tailored ML algorithm rankings and business insights.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`border border-dashed rounded-lg px-6 py-12 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/50'
              : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.xlsx,.xls,.ods"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="mx-auto w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-blue-600 mb-4">
            {isParsing ? (
              <FileSpreadsheet className="w-5 h-5" />
            ) : (
              <Upload className="w-5 h-5" />
            )}
          </div>
          <p className="font-display text-base font-semibold text-slate-900">
            {isParsing ? 'Reading and profiling dataset...' : 'Drop a CSV or Excel file here, or click to browse'}
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            Supports .csv, .xlsx, and .xls workbooks · Parsed locally in your browser before AI analysis
          </p>
          <div className="mt-5">
            <button
              type="button"
              disabled={isParsing}
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Select Dataset File
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 px-4 py-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 pt-6 border-t border-slate-100">
          <label
            htmlFor="initial-business-context"
            className="block text-sm font-medium text-slate-800 mb-1.5"
          >
            Optional Business Question or Focus Area
          </label>
          <input
            id="initial-business-context"
            type="text"
            value={businessContext}
            onChange={(e) => onBusinessContextChange(e.target.value)}
            placeholder="e.g., Predict 90-day customer churn, forecast weekly regional demand, or segment high-value buyers"
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Leave blank to let Gemini automatically infer all viable analytical objectives from the schema.
          </p>
        </div>
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Try with a Sample Dataset
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Test the automated profiler and dynamic Gemini recommendations right away
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAMPLE_DATASETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isParsing}
              onClick={() => onSampleSelected(sample)}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {sample.label}
                </span>
                <Database className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                {sample.description}
              </p>
              <p className="mt-3 text-xs font-mono text-slate-400">
                {sample.fileName}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

# AlgoData Advisor

**AI-powered algorithm recommendations for any dataset.**

AlgoData Advisor is an interactive data profiling and machine learning advisory application built with React, TypeScript, Express, and the Google Gemini API. Upload any CSV or Excel workbook to automatically inspect column schemas, data types, missing values, and data quality issues—and dynamically generate tailored machine learning algorithm rankings, statistical techniques, and business impact insights.

---

## Features

- **CSV & Excel Support**: Upload `.csv`, `.tsv`, `.xlsx`, `.xls`, or `.ods` files, including multi-sheet Excel workbooks with interactive sheet switching.
- **Automated Dataset Profiling**:
  - Infers semantic column types (`Numeric (Continuous)`, `Numeric (Discrete)`, `Categorical`, `Boolean`, `DateTime`, `Identifier / Key`, `Free Text`, `Empty`).
  - Computes per-column metrics including missing counts/percentages, unique counts, quartiles (`Q1`, `Median`, `Q3`), min/max/mean/standard deviation, IQR outlier counts, date spans, and top category frequencies.
  - Detects duplicate rows, constant columns, high-cardinality features, severe missingness, and small-sample or high-dimensionality risks.
- **Dynamic Gemini AI Recommendations**:
  - Sends only a compact dataset summary (column names, types, missingness, statistics, quality flags, and 5 sample rows) to the server-side `/api/analyze` endpoint.
  - Identifies viable analytical objectives, target variables, recommended input features, and columns to exclude.
  - Recommends and ranks suitable machine learning algorithms without restricting to a fixed list, complete with a dedicated justification for the #1 best-suited algorithm per objective.
  - Suggests relevant statistical and analytical techniques mapped to exact dataset columns.
  - Explains practical business applications, expected outcomes, and analytical limitations/risks.
- **Interactive Views & Export**: Switch between **Overview & Quality**, **Column Profiler**, **Data Preview**, and **ML & AI Advisor**, or export the complete profiling and AI advisory report as a Markdown file.
- **Built-In Sample Datasets**: Test immediately with sample datasets covering customer churn, retail demand forecasting, and residential property pricing.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Client-Side Parsing & Profiling**: PapaParse (CSV), SheetJS `xlsx` (Excel)
- **Backend**: Node.js, Express, `@google/genai` SDK
- **Build & Tooling**: Vite, `tsx`

---

## Project Structure

```text
├── api/
│   ├── analyze.ts                    # Vercel serverless function for POST /api/analyze
│   └── health.ts                     # Vercel serverless health check endpoint
├── lib/
│   └── geminiAnalyzer.ts             # Shared Gemini API analyzer and schema validation
├── server.ts                         # Express server, Vite middleware, and /api/analyze Gemini endpoint
├── index.html                        # App shell and typography setup
├── metadata.json                     # Application metadata
├── package.json                      # Dependencies and scripts
└── src/
    ├── App.tsx                       # Main application layout and state management
    ├── index.css                     # Tailwind CSS base styles
    ├── types/analysis.ts             # TypeScript types for profiling and AI outputs
    ├── utils/
    │   ├── datasetProfiler.ts        # Deterministic CSV/Excel parser and column profiler
    │   ├── sampleDatasets.ts         # Built-in sample CSV datasets
    │   └── exportReport.ts           # Markdown report generator
    └── components/
        ├── UploadWorkspace.tsx       # Drag-and-drop upload and sample dataset picker
        ├── OverviewAndQualityView.tsx# Dataset metrics, type composition, and quality audit
        ├── ColumnProfilerView.tsx    # Searchable schema table and column inspector
        ├── DataPreviewView.tsx       # Paginated raw row preview
        └── RecommendationsView.tsx   # Dynamic ML objectives, ranked algorithms, and insights
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file (or configure secrets in your hosting environment) based on `.env.example`:

```env
GEMINI_API_KEY="your_gemini_api_key"
```

### 3. Run in Development

```bash
npm run dev
```

The application runs on `http://localhost:3000`.

### 4. Build & Run in Production

```bash
npm run build
npm start
```

### 5. Deploying to Vercel

1. Push the repository to GitHub and import it into Vercel (Framework Preset: **Vite**).
2. In Vercel **Project Settings → Environment Variables**, add `GEMINI_API_KEY` with your Gemini API key.
3. Deploy — Vercel automatically builds the static frontend (`dist/`) and serves `/api/analyze` and `/api/health` from the `api/` directory.

---

## How It Works

1. **Local Parsing & Profiling**: Uploaded CSV or Excel files are parsed directly in the browser to compute column-level statistics, semantic types, duplicate counts, and data quality findings without transferring the entire raw dataset to the model.
2. **Server-Side Gemini Analysis**: A compact JSON summary (schema, summary statistics, quality flags, and 5 sample rows) is sent to `/api/analyze`, which invokes the Gemini API with a structured JSON response schema, single-attempt retry handling, and explicit error reporting for missing/invalid API keys, quota limits, or malformed JSON.
3. **Interactive Exploration & Export**: Review automated quality diagnostics alongside ranked ML recommendations, refine the analysis with an optional business focus, and export a formatted Markdown report.

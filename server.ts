import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

interface IncomingColumnSummary {
  name: string;
  inferredType: string;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  uniquenessRatio: number;
  sampleValues: string[];
  qualityFlags: string[];
  numericStats?: {
    min: number;
    max: number;
    mean: number;
    median: number;
    stdDev: number;
    q1: number;
    q3: number;
    outlierCount: number;
    zeroCount: number;
    negativeCount: number;
  };
  categoricalStats?: {
    topValues: { value: string; count: number; percentage: number }[];
    avgLength: number;
  };
  dateStats?: {
    earliest: string;
    latest: string;
    spanDays: number;
  };
}

interface AnalyzeRequestBody {
  profile: {
    fileName: string;
    fileFormat: string;
    sheetName?: string;
    rowCount: number;
    columnCount: number;
    duplicateRowCount: number;
    totalMissingCells: number;
    overallMissingPercentage: number;
    typeBreakdown: Record<string, number>;
    columns: IncomingColumnSummary[];
    qualityIssues: {
      severity: string;
      scope: string;
      title: string;
      detail: string;
    }[];
    sampleRows: Record<string, unknown>[];
  };
  businessContext?: string;
}

const analysisResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    datasetDomainSummary: {
      type: Type.STRING,
      description:
        'A concise 2-3 sentence summary identifying the likely domain, real-world entity granularity (what each row represents), and key characteristics of this dataset.',
    },
    structureAssessment: {
      type: Type.STRING,
      description:
        'Assessment of dataset size, feature-to-row ratio, data type mix, temporal coverage, and structural readiness for modeling.',
    },
    preprocessingPlan: {
      type: Type.ARRAY,
      description:
        'Concrete data cleaning, missing value treatment, encoding, scaling, outlier handling, and feature engineering actions required before modeling.',
      items: {
        type: Type.OBJECT,
        properties: {
          target: {
            type: Type.STRING,
            description: 'Specific column name(s) or Dataset-wide.',
          },
          issue: {
            type: Type.STRING,
            description: 'Identified quality, missingness, skew, leakage, or representation issue.',
          },
          recommendation: {
            type: Type.STRING,
            description: 'Specific preprocessing or feature engineering technique to apply.',
          },
          priority: {
            type: Type.STRING,
            description: 'Must be exactly one of: High, Medium, Low.',
          },
        },
        required: ['target', 'issue', 'recommendation', 'priority'],
      },
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      description:
        '2 to 3 high-impact analytical/ML objectives achievable with this dataset, each with target/input variables and dynamically ranked ML algorithms (not restricted to any fixed list).',
      items: {
        type: Type.OBJECT,
        properties: {
          objectiveTitle: {
            type: Type.STRING,
            description: 'Clear, action-oriented analytical objective title.',
          },
          problemCategory: {
            type: Type.STRING,
            description:
              'ML task type, e.g., Binary Classification, Multi-Class Classification, Regression, Clustering / Segmentation, Time-Series Forecasting, Anomaly Detection, Survival Analysis, Causal Uplift, Association Mining, etc.',
          },
          targetVariable: {
            type: Type.STRING,
            description:
              'Exact column name for the target variable, or "Unsupervised (No explicit target)" if unsupervised.',
          },
          inputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Exact column names recommended as input predictors/features.',
          },
          excludedVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Columns to exclude (e.g. IDs, leakage columns, constant columns, high-missingness columns) with brief parenthetical reason.',
          },
          objectiveRationale: {
            type: Type.STRING,
            description: 'Why this objective is valuable and feasible given the dataset columns and row count.',
          },
          bestSuitedAlgorithm: {
            type: Type.STRING,
            description: 'Name of the #1 ranked algorithm best suited for this objective.',
          },
          bestAlgorithmJustification: {
            type: Type.STRING,
            description:
              'Detailed justification explaining why the #1 algorithm outperforms the lower-ranked candidates for this specific dataset structure, size, and feature profile.',
          },
          rankedAlgorithms: {
            type: Type.ARRAY,
            description:
              'Exactly 3 suitable ML algorithms ranked 1 (best) to 3, selected dynamically without restricting to a predefined list.',
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                family: {
                  type: Type.STRING,
                  description: 'e.g., Gradient Boosted Trees, Generalized Linear Model, Neural Tabular, Density Clustering, State-Space Time Series, Kernel Method, Bayesian Network, etc.',
                },
                fitRationale: {
                  type: Type.STRING,
                  description: 'Why this algorithm fits the dataset properties (row count, feature types, missingness, non-linearity, interpretability).',
                },
                strengthsForDataset: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                caveatsAndRequirements: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'rank',
                'algorithmName',
                'family',
                'fitRationale',
                'strengthsForDataset',
                'caveatsAndRequirements',
              ],
            },
          },
        },
        required: [
          'objectiveTitle',
          'problemCategory',
          'targetVariable',
          'inputVariables',
          'excludedVariables',
          'objectiveRationale',
          'bestSuitedAlgorithm',
          'bestAlgorithmJustification',
          'rankedAlgorithms',
        ],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      description:
        '3 to 4 relevant statistical and analytical techniques tailored to the columns in this dataset.',
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          purpose: { type: Type.STRING },
          applicableColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          expectedInsight: { type: Type.STRING },
        },
        required: ['techniqueName', 'purpose', 'applicableColumns', 'expectedInsight'],
      },
    },
    businessImpact: {
      type: Type.OBJECT,
      properties: {
        businessApplications: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              useCase: { type: Type.STRING },
              stakeholder: { type: Type.STRING },
              decisionSupported: { type: Type.STRING },
            },
            required: ['useCase', 'stakeholder', 'decisionSupported'],
          },
        },
        expectedOutcomes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Concrete operational or strategic outcomes expected from deploying these analyses.',
        },
        limitationsAndRisks: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Dataset limitations, statistical risks, sample bias, leakage risks, or deployment caveats.',
        },
      },
      required: ['businessApplications', 'expectedOutcomes', 'limitationsAndRisks'],
    },
  },
  required: [
    'datasetDomainSummary',
    'structureAssessment',
    'preprocessingPlan',
    'analyticalObjectives',
    'statisticalTechniques',
    'businessImpact',
  ],
};

class InvalidJsonResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidJsonResponseError';
  }
}

function extractErrorMessage(error: unknown): string {
  let raw = '';
  if (error instanceof Error) {
    raw = error.message;
  } else if (typeof error === 'string') {
    raw = error;
  } else {
    try {
      raw = JSON.stringify(error);
    } catch {
      raw = String(error);
    }
  }

  // Unwrap nested Gemini API JSON error payload if present
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string; status?: string; code?: number } };
    if (parsed?.error?.message) {
      const codePrefix = parsed.error.code ? `[${parsed.error.code}${parsed.error.status ? ` ${parsed.error.status}` : ''}] ` : '';
      return `${codePrefix}${parsed.error.message}`;
    }
  } catch {
    // Keep raw string when not JSON
  }
  return raw;
}

function isAuthErrorMessage(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    lower.includes('401') ||
    lower.includes('403')
  );
}

function isQuotaErrorMessage(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('429')
  );
}

function parseModelJson(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(withoutFences);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new InvalidJsonResponseError('Gemini returned JSON that is not an object.');
    }
    return parsed as Record<string, unknown>;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new InvalidJsonResponseError(
      `Gemini returned invalid JSON (${detail}).`
    );
  }
}

async function generateWithSingleRetry(
  ai: GoogleGenAI,
  prompt: string
): Promise<Record<string, unknown>> {
  let lastError: unknown;

  // Attempt 0 (initial) + Attempt 1 (single retry)
  for (let attempt = 0; attempt <= 1; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a Principal Data Scientist. Inspect the compact dataset summary (column names, types, missing values, statistics, quality flags, and 5 sample rows) to generate concise, dataset-specific ML, statistical, preprocessing, and business recommendations. Keep each rationale and description crisp (1-2 sentences). Never restrict algorithm choices to a fixed list—pick whatever genuinely fits the data size, column types, missingness, cardinality, and domain (e.g., CatBoost, LightGBM, ElasticNet, Prophet, SARIMAX, Isolation Forest, HDBSCAN, Cox PH, etc.). Cite exact column names.',
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new InvalidJsonResponseError('Gemini returned an empty response instead of JSON.');
      }

      return parseModelJson(text);
    } catch (error) {
      lastError = error;
      const msg = extractErrorMessage(error);
      if (isAuthErrorMessage(msg) || attempt === 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }

  throw lastError;
}

function buildDatasetPrompt(body: AnalyzeRequestBody): string {
  const { profile, businessContext } = body;

  const compactColumns = profile.columns.slice(0, 50).map((col) => ({
    name: col.name,
    type: col.inferredType,
    missingCount: col.missingCount,
    missingPct: col.missingPercentage,
    uniqueCount: col.uniqueCount,
    flags: col.qualityFlags,
    numericStats: col.numericStats,
    categoricalTop: col.categoricalStats?.topValues.slice(0, 3),
    dateStats: col.dateStats,
  }));

  const truncatedNotice =
    profile.columns.length > 50
      ? `Note: Showing first 50 of ${profile.columns.length} columns.`
      : '';

  const payload = {
    fileName: profile.fileName,
    fileFormat: profile.fileFormat,
    sheetName: profile.sheetName,
    rowCount: profile.rowCount,
    columnCount: profile.columnCount,
    duplicateRowCount: profile.duplicateRowCount,
    totalMissingCells: profile.totalMissingCells,
    overallMissingPercentage: profile.overallMissingPercentage,
    typeBreakdown: profile.typeBreakdown,
    detectedQualityIssues: profile.qualityIssues.slice(0, 12),
    columns: compactColumns,
    sampleRows: (profile.sampleRows ?? []).slice(0, 5),
  };

  return [
    'Analyze the following compact dataset summary and return a JSON ML & statistical recommendation plan.',
    businessContext?.trim()
      ? `User business focus: "${businessContext.trim()}"`
      : 'Infer the strongest analytical objectives directly from the schema, statistics, and 5 sample rows.',
    truncatedNotice,
    'Compact Dataset Summary JSON:',
    JSON.stringify(payload),
  ]
    .filter(Boolean)
    .join('\n\n');
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as AnalyzeRequestBody | undefined;
      if (
        !body ||
        !body.profile ||
        !Array.isArray(body.profile.columns) ||
        body.profile.columns.length === 0
      ) {
        res.status(400).json({
          error: 'Invalid dataset profile. Please upload a valid non-empty CSV or Excel dataset.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = buildDatasetPrompt(body);
      const parsed = await generateWithSingleRetry(ai, prompt);

      res.json({
        ...parsed,
        generatedAt: new Date().toISOString(),
        modelUsed: MODEL_NAME,
      });
    } catch (error) {
      console.error('Error in /api/analyze:', error);
      const message = extractErrorMessage(error);

      if (isAuthErrorMessage(message)) {
        res.status(403).json({
          error: `Invalid Gemini API key (${message}). Check GEMINI_API_KEY in Settings > Secrets.`,
        });
        return;
      }

      if (isQuotaErrorMessage(message)) {
        res.status(429).json({
          error: `Gemini API quota or rate limit exceeded (${message}).`,
        });
        return;
      }

      if (error instanceof InvalidJsonResponseError || error instanceof SyntaxError) {
        res.status(502).json({
          error: `Gemini returned invalid JSON (${message}).`,
        });
        return;
      }

      res.status(500).json({
        error: message || 'Unexpected error during Gemini analysis.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AlgoData Advisor server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

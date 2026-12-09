import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  ColumnProfile,
  ColumnSemanticType,
  DatasetProfile,
  DatasetQualityIssue,
} from '../types/analysis';

const MISSING_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'null',
  'nan',
  'none',
  'nil',
  'undefined',
  '-',
  '--',
  '?',
]);

const BOOLEAN_TOKENS = new Set(['true', 'false', 'yes', 'no', 'y', 'n']);

function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  if (val instanceof Date) return Number.isNaN(val.getTime());
  const str = String(val).trim().toLowerCase();
  return MISSING_TOKENS.has(str);
}

function normalizeCellValue(val: unknown): string | number | boolean | null {
  if (isMissingValue(val)) return null;
  if (val instanceof Date) {
    return val.toISOString().split('T')[0];
  }
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val;
  return String(val).trim();
}

function parseNumericCandidate(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Strip common currency symbols, commas, and trailing percent
  const cleaned = trimmed.replace(/^[$€£¥₹]\s*/, '').replace(/,/g, '').replace(/%$/, '');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseDateCandidate(raw: string): Date | null {
  const trimmed = raw.trim();
  // Reject plain numbers like "2024" or "123456"
  if (/^[+-]?\d+(\.\d+)?$/.test(trimmed)) return null;
  // Require date-like separators or month names
  if (!/[-/:T]|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(trimmed)) {
    return null;
  }
  const timestamp = Date.parse(trimmed);
  if (Number.isNaN(timestamp)) return null;
  const d = new Date(timestamp);
  const year = d.getUTCFullYear();
  if (year < 1900 || year > 2100) return null;
  return d;
}

function computeQuantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function roundTo(val: number, decimals = 3): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function sanitizeHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((header, idx) => {
    const base = (header ?? '').toString().trim() || `Column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function profileParsedRows(
  rows: Record<string, unknown>[],
  rawHeaders: string[],
  meta: {
    fileName: string;
    fileFormat: 'CSV' | 'Excel';
    fileSizeBytes: number;
    sheetName?: string;
    availableSheets?: string[];
  }
): DatasetProfile {
  const headers = sanitizeHeaders(rawHeaders);
  const rowCount = rows.length;
  const columnCount = headers.length;

  // Normalize rows with sanitized headers
  const normalizedRows: Record<string, string | number | boolean | null>[] = rows.map((row) => {
    const out: Record<string, string | number | boolean | null> = {};
    headers.forEach((cleanHeader, idx) => {
      const originalKey = rawHeaders[idx];
      out[cleanHeader] = normalizeCellValue(row[originalKey]);
    });
    return out;
  });

  // Duplicate row count
  const seenRows = new Set<string>();
  let duplicateRowCount = 0;
  for (const r of normalizedRows) {
    const signature = headers.map((h) => String(r[h] ?? '__NULL__')).join('\u0001');
    if (seenRows.has(signature)) {
      duplicateRowCount++;
    } else {
      seenRows.add(signature);
    }
  }

  let totalMissingCells = 0;
  const columns: ColumnProfile[] = [];
  const qualityIssues: DatasetQualityIssue[] = [];

  const typeBreakdown: Record<ColumnSemanticType, number> = {
    'Numeric (Continuous)': 0,
    'Numeric (Discrete)': 0,
    Categorical: 0,
    Boolean: 0,
    DateTime: 0,
    'Identifier / Key': 0,
    'Free Text': 0,
    Empty: 0,
  };

  headers.forEach((colName, colIndex) => {
    const nonNullStrings: string[] = [];
    let missingCount = 0;

    for (const row of normalizedRows) {
      const val = row[colName];
      if (val === null) {
        missingCount++;
      } else {
        nonNullStrings.push(String(val));
      }
    }

    totalMissingCells += missingCount;
    const nonNullCount = nonNullStrings.length;
    const missingPercentage = rowCount > 0 ? roundTo((missingCount / rowCount) * 100, 1) : 0;

    const valueCounts = new Map<string, number>();
    for (const s of nonNullStrings) {
      valueCounts.set(s, (valueCounts.get(s) ?? 0) + 1);
    }
    const uniqueCount = valueCounts.size;
    const uniquenessRatio = nonNullCount > 0 ? roundTo(uniqueCount / nonNullCount, 3) : 0;

    const sampleValues = Array.from(valueCounts.keys()).slice(0, 6);
    const qualityFlags: string[] = [];

    let inferredType: ColumnSemanticType = 'Categorical';
    let numericStats: ColumnProfile['numericStats'];
    let categoricalStats: ColumnProfile['categoricalStats'];
    let dateStats: ColumnProfile['dateStats'];

    if (nonNullCount === 0) {
      inferredType = 'Empty';
      qualityFlags.push('100% missing values');
    } else {
      const numericMatches: number[] = [];
      const dateMatches: Date[] = [];
      let boolCount = 0;

      for (const s of nonNullStrings) {
        if (BOOLEAN_TOKENS.has(s.toLowerCase())) {
          boolCount++;
        }
        const num = parseNumericCandidate(s);
        if (num !== null) {
          numericMatches.push(num);
        }
        const dt = parseDateCandidate(s);
        if (dt !== null) {
          dateMatches.push(dt);
        }
      }

      const boolRatio = boolCount / nonNullCount;
      const numericRatio = numericMatches.length / nonNullCount;
      const dateRatio = dateMatches.length / nonNullCount;
      const looksLikeIdByName = /^(id|.*_id|uuid|guid|sku|code|serial|phone|zip|postal)$/i.test(
        colName.replace(/\s+/g, '_')
      );

      if (boolRatio >= 0.98 && uniqueCount <= 2) {
        inferredType = 'Boolean';
      } else if (dateRatio >= 0.9) {
        inferredType = 'DateTime';
        const sortedDates = [...dateMatches].sort((a, b) => a.getTime() - b.getTime());
        const earliest = sortedDates[0].toISOString().split('T')[0];
        const latest = sortedDates[sortedDates.length - 1].toISOString().split('T')[0];
        const spanDays = Math.round(
          (sortedDates[sortedDates.length - 1].getTime() - sortedDates[0].getTime()) /
            (1000 * 60 * 60 * 24)
        );
        dateStats = { earliest, latest, spanDays };
      } else if (numericRatio >= 0.92) {
        if (numericRatio < 1) {
          qualityFlags.push('Mixed numeric & text values');
        }
        const sorted = [...numericMatches].sort((a, b) => a - b);
        const n = sorted.length;
        const min = sorted[0];
        const max = sorted[n - 1];
        const sum = sorted.reduce((acc, v) => acc + v, 0);
        const mean = sum / n;
        const median = computeQuantile(sorted, 0.5);
        const q1 = computeQuantile(sorted, 0.25);
        const q3 = computeQuantile(sorted, 0.75);
        const iqr = q3 - q1;
        const lowerFence = q1 - 1.5 * iqr;
        const upperFence = q3 + 1.5 * iqr;
        const outlierCount =
          iqr > 0 ? sorted.filter((v) => v < lowerFence || v > upperFence).length : 0;
        const variance = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
        const stdDev = Math.sqrt(variance);
        const zeroCount = sorted.filter((v) => v === 0).length;
        const negativeCount = sorted.filter((v) => v < 0).length;

        const allIntegers = sorted.every((v) => Number.isInteger(v));
        if (looksLikeIdByName && uniquenessRatio >= 0.95 && rowCount >= 12) {
          inferredType = 'Identifier / Key';
          qualityFlags.push('Likely row identifier');
        } else if (allIntegers && uniqueCount <= 25) {
          inferredType = 'Numeric (Discrete)';
        } else {
          inferredType = allIntegers && uniquenessRatio > 0.85 ? 'Numeric (Discrete)' : 'Numeric (Continuous)';
        }

        numericStats = {
          min: roundTo(min, 3),
          max: roundTo(max, 3),
          mean: roundTo(mean, 3),
          median: roundTo(median, 3),
          stdDev: roundTo(stdDev, 3),
          q1: roundTo(q1, 3),
          q3: roundTo(q3, 3),
          outlierCount,
          zeroCount,
          negativeCount,
        };

        if (outlierCount > 0 && outlierCount / n >= 0.05) {
          qualityFlags.push(`${outlierCount} statistical outliers`);
        }
      } else {
        const avgLength =
          nonNullStrings.reduce((acc, s) => acc + s.length, 0) / nonNullCount;

        if (looksLikeIdByName || (uniquenessRatio >= 0.96 && rowCount >= 15 && avgLength <= 40)) {
          inferredType = 'Identifier / Key';
          qualityFlags.push('Likely identifier (exclude from features)');
        } else if (avgLength > 45 || (uniquenessRatio > 0.75 && avgLength > 24)) {
          inferredType = 'Free Text';
          qualityFlags.push('Unstructured text (requires NLP/embedding)');
        } else {
          inferredType = 'Categorical';
          if (uniqueCount > 30) {
            qualityFlags.push('High cardinality (>30 categories)');
          }
        }

        const topValues = Array.from(valueCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([value, count]) => ({
            value,
            count,
            percentage: roundTo((count / nonNullCount) * 100, 1),
          }));

        categoricalStats = {
          topValues,
          avgLength: roundTo(avgLength, 1),
        };

        if (
          inferredType === 'Categorical' &&
          uniqueCount > 1 &&
          topValues[0] &&
          topValues[0].percentage >= 85
        ) {
          qualityFlags.push(`Dominant category (${topValues[0].percentage}%)`);
        }
      }
    }

    if (uniqueCount === 1 && nonNullCount > 1) {
      qualityFlags.push('Constant value (zero variance)');
    }
    if (missingPercentage >= 40) {
      qualityFlags.push(`Severe missingness (${missingPercentage}%)`);
    } else if (missingPercentage >= 10) {
      qualityFlags.push(`Moderate missingness (${missingPercentage}%)`);
    } else if (missingCount > 0) {
      qualityFlags.push(`${missingCount} missing`);
    }

    typeBreakdown[inferredType]++;

    // Generate structured quality issues
    if (inferredType === 'Empty') {
      qualityIssues.push({
        id: `empty-${colName}`,
        severity: 'Critical',
        scope: colName,
        title: `Column "${colName}" contains only missing values`,
        detail: `All ${rowCount} rows are empty or null.`,
        suggestedAction: 'Drop this column before exploratory or predictive modeling.',
      });
    } else if (missingPercentage >= 40) {
      qualityIssues.push({
        id: `missing-crit-${colName}`,
        severity: 'Critical',
        scope: colName,
        title: `Severe missing data in "${colName}" (${missingPercentage}%)`,
        detail: `${missingCount} of ${rowCount} rows are missing.`,
        suggestedAction:
          'Evaluate whether missingness is informative (add missingness indicator) or drop the column.',
      });
    } else if (missingPercentage > 0) {
      qualityIssues.push({
        id: `missing-warn-${colName}`,
        severity: missingPercentage >= 10 ? 'Warning' : 'Info',
        scope: colName,
        title: `Missing values in "${colName}" (${missingPercentage}%)`,
        detail: `${missingCount} of ${rowCount} cells require imputation or row filtering.`,
        suggestedAction:
          inferredType.startsWith('Numeric')
            ? 'Impute using median (robust to outliers) or model-based KNN/Iterative imputer.'
            : 'Impute using mode or an explicit "Missing" category.',
      });
    }

    if (uniqueCount === 1 && nonNullCount > 1) {
      qualityIssues.push({
        id: `const-${colName}`,
        severity: 'Warning',
        scope: colName,
        title: `Zero-variance column "${colName}"`,
        detail: `Every non-null row contains the exact same value ("${sampleValues[0]}").`,
        suggestedAction: 'Remove constant columns as they carry zero predictive signal.',
      });
    }

    if (numericStats && numericStats.outlierCount > 0 && numericStats.outlierCount / nonNullCount >= 0.05) {
      qualityIssues.push({
        id: `outliers-${colName}`,
        severity: 'Warning',
        scope: colName,
        title: `Outliers detected in "${colName}"`,
        detail: `${numericStats.outlierCount} values fall outside 1.5×IQR bounds (range ${numericStats.min} to ${numericStats.max}).`,
        suggestedAction: 'Inspect for data-entry errors; apply log transform, winsorization, or tree-based models.',
      });
    }

    columns.push({
      name: colName,
      index: colIndex,
      inferredType,
      nonNullCount,
      missingCount,
      missingPercentage,
      uniqueCount,
      uniquenessRatio,
      sampleValues,
      qualityFlags,
      numericStats,
      categoricalStats,
      dateStats,
    });
  });

  if (duplicateRowCount > 0) {
    qualityIssues.unshift({
      id: 'dup-rows',
      severity: 'Warning',
      scope: 'Dataset-wide',
      title: `${duplicateRowCount} duplicate row${duplicateRowCount === 1 ? '' : 's'} detected`,
      detail: `${roundTo((duplicateRowCount / Math.max(rowCount, 1)) * 100, 1)}% of records are exact duplicates.`,
      suggestedAction: 'Deduplicate records prior to train/test split to prevent data leakage.',
    });
  }

  if (rowCount < 50) {
    qualityIssues.push({
      id: 'small-n',
      severity: 'Warning',
      scope: 'Dataset-wide',
      title: `Small sample size (${rowCount} rows)`,
      detail: 'Limited sample size increases overfitting risk for high-capacity models.',
      suggestedAction: 'Prefer regularized linear models, shallow trees, or cross-validation over deep neural nets.',
    });
  }

  if (columnCount > rowCount && rowCount > 0) {
    qualityIssues.push({
      id: 'high-dim',
      severity: 'Warning',
      scope: 'Dataset-wide',
      title: `High dimensionality (${columnCount} columns vs ${rowCount} rows)`,
      detail: 'More features than observations (p > n) can cause instability.',
      suggestedAction: 'Use L1/Lasso regularization, PCA, or feature selection.',
    });
  }

  const totalCells = rowCount * columnCount;
  const overallMissingPercentage =
    totalCells > 0 ? roundTo((totalMissingCells / totalCells) * 100, 2) : 0;

  return {
    fileName: meta.fileName,
    fileFormat: meta.fileFormat,
    sheetName: meta.sheetName,
    availableSheets: meta.availableSheets,
    fileSizeBytes: meta.fileSizeBytes,
    rowCount,
    columnCount,
    duplicateRowCount,
    totalMissingCells,
    overallMissingPercentage,
    typeBreakdown,
    columns,
    qualityIssues,
    sampleRows: normalizedRows.slice(0, 8),
    previewRows: normalizedRows.slice(0, 50),
  };
}

export async function parseCsvFile(file: File): Promise<DatasetProfile> {
  const text = await file.text();
  return parseCsvText(text, file.name, file.size);
}

export function parseCsvText(
  csvText: string,
  fileName: string,
  fileSizeBytes = csvText.length
): DatasetProfile {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });

  const headers = parsed.meta.fields ?? [];
  if (headers.length === 0 || parsed.data.length === 0) {
    throw new Error('The CSV file appears to be empty or lacks valid column headers.');
  }

  return profileParsedRows(parsed.data, headers, {
    fileName,
    fileFormat: 'CSV',
    fileSizeBytes,
  });
}

export async function parseExcelFile(
  file: File,
  requestedSheetName?: string
): Promise<DatasetProfile> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

  if (!workbook.SheetNames.length) {
    throw new Error('The Excel workbook contains no sheets.');
  }

  const sheetName =
    requestedSheetName && workbook.SheetNames.includes(requestedSheetName)
      ? requestedSheetName
      : workbook.SheetNames[0];

  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null });

  // Find first non-empty row as header
  const headerRowIndex = matrix.findIndex(
    (row) => Array.isArray(row) && row.some((cell) => !isMissingValue(cell))
  );
  if (headerRowIndex === -1) {
    throw new Error(`Sheet "${sheetName}" appears to be empty.`);
  }

  const rawHeaders = (matrix[headerRowIndex] as unknown[]).map((h, i) =>
    h === null || h === undefined || String(h).trim() === '' ? `Column_${i + 1}` : String(h).trim()
  );

  const dataRows: Record<string, unknown>[] = [];
  for (let r = headerRowIndex + 1; r < matrix.length; r++) {
    const rowArr = matrix[r] as unknown[];
    if (!Array.isArray(rowArr) || rowArr.every((cell) => isMissingValue(cell))) {
      continue;
    }
    const obj: Record<string, unknown> = {};
    rawHeaders.forEach((h, idx) => {
      obj[h] = rowArr[idx] ?? null;
    });
    dataRows.push(obj);
  }

  if (dataRows.length === 0) {
    throw new Error(`Sheet "${sheetName}" has headers but no data rows.`);
  }

  return profileParsedRows(dataRows, rawHeaders, {
    fileName: file.name,
    fileFormat: 'Excel',
    fileSizeBytes: file.size,
    sheetName,
    availableSheets: workbook.SheetNames,
  });
}

export async function parseDatasetFile(
  file: File,
  sheetName?: string
): Promise<DatasetProfile> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv') || lower.endsWith('.tsv')) {
    return parseCsvFile(file);
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.ods')) {
    return parseExcelFile(file, sheetName);
  }
  throw new Error('Unsupported file format. Please upload a .csv, .xlsx, or .xls file.');
}

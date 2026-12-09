export type ColumnSemanticType =
  | 'Numeric (Continuous)'
  | 'Numeric (Discrete)'
  | 'Categorical'
  | 'Boolean'
  | 'DateTime'
  | 'Identifier / Key'
  | 'Free Text'
  | 'Empty';

export type QualitySeverity = 'Critical' | 'Warning' | 'Info';

export interface TopCategoryItem {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnProfile {
  name: string;
  index: number;
  inferredType: ColumnSemanticType;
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
    topValues: TopCategoryItem[];
    avgLength: number;
  };
  dateStats?: {
    earliest: string;
    latest: string;
    spanDays: number;
  };
}

export interface DatasetQualityIssue {
  id: string;
  severity: QualitySeverity;
  scope: string;
  title: string;
  detail: string;
  suggestedAction: string;
}

export interface DatasetProfile {
  fileName: string;
  fileFormat: 'CSV' | 'Excel';
  sheetName?: string;
  availableSheets?: string[];
  fileSizeBytes: number;
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  totalMissingCells: number;
  overallMissingPercentage: number;
  typeBreakdown: Record<ColumnSemanticType, number>;
  columns: ColumnProfile[];
  qualityIssues: DatasetQualityIssue[];
  sampleRows: Record<string, string | number | boolean | null>[];
  previewRows: Record<string, string | number | boolean | null>[];
}

export interface PreprocessingStep {
  target: string;
  issue: string;
  recommendation: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface RankedAlgorithm {
  rank: number;
  algorithmName: string;
  family: string;
  fitRationale: string;
  strengthsForDataset: string[];
  caveatsAndRequirements: string[];
}

export interface AnalyticalObjectiveRecommendation {
  objectiveTitle: string;
  problemCategory: string;
  targetVariable: string;
  inputVariables: string[];
  excludedVariables: string[];
  objectiveRationale: string;
  bestSuitedAlgorithm: string;
  bestAlgorithmJustification: string;
  rankedAlgorithms: RankedAlgorithm[];
}

export interface StatisticalTechniqueRecommendation {
  techniqueName: string;
  purpose: string;
  applicableColumns: string[];
  expectedInsight: string;
}

export interface BusinessImpactAnalysis {
  businessApplications: {
    useCase: string;
    stakeholder: string;
    decisionSupported: string;
  }[];
  expectedOutcomes: string[];
  limitationsAndRisks: string[];
}

export interface GeminiAnalysisResult {
  datasetDomainSummary: string;
  structureAssessment: string;
  preprocessingPlan: PreprocessingStep[];
  analyticalObjectives: AnalyticalObjectiveRecommendation[];
  statisticalTechniques: StatisticalTechniqueRecommendation[];
  businessImpact: BusinessImpactAnalysis;
  generatedAt: string;
  modelUsed: string;
}

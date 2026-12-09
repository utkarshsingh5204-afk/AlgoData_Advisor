import type { DatasetProfile, GeminiAnalysisResult } from '../types/analysis';

export function buildMarkdownReport(
  profile: DatasetProfile,
  analysis: GeminiAnalysisResult | null
): string {
  const lines: string[] = [];

  lines.push(`# Dataset & ML Advisory Report: ${profile.fileName}`);
  lines.push(
    `Generated on ${new Date().toLocaleString()} · Format: ${profile.fileFormat}${profile.sheetName ? ` (Sheet: ${profile.sheetName})` : ''}`
  );
  lines.push('');
  lines.push('## 1. Dataset Structural Profile');
  lines.push(`- **Rows:** ${profile.rowCount.toLocaleString()}`);
  lines.push(`- **Columns:** ${profile.columnCount}`);
  lines.push(`- **Duplicate Rows:** ${profile.duplicateRowCount.toLocaleString()}`);
  lines.push(
    `- **Missing Cells:** ${profile.totalMissingCells.toLocaleString()} (${profile.overallMissingPercentage}%)`
  );
  lines.push('');

  lines.push('### Column Inventory');
  lines.push('| Column | Inferred Type | Missing % | Unique | Quality Flags |');
  lines.push('| --- | --- | ---: | ---: | --- |');
  for (const col of profile.columns) {
    lines.push(
      `| ${col.name} | ${col.inferredType} | ${col.missingPercentage}% | ${col.uniqueCount} | ${col.qualityFlags.join('; ') || 'None'} |`
    );
  }
  lines.push('');

  if (profile.qualityIssues.length > 0) {
    lines.push('## 2. Automated Data Quality Findings');
    for (const issue of profile.qualityIssues) {
      lines.push(
        `- **[${issue.severity}] ${issue.title}** (${issue.scope}): ${issue.detail} *Action:* ${issue.suggestedAction}`
      );
    }
    lines.push('');
  }

  if (analysis) {
    lines.push('## 3. Gemini AI Domain & Structure Assessment');
    lines.push(analysis.datasetDomainSummary);
    lines.push('');
    lines.push(analysis.structureAssessment);
    lines.push('');

    lines.push('## 4. Recommended Preprocessing Plan');
    for (const step of analysis.preprocessingPlan) {
      lines.push(
        `- **[${step.priority}] ${step.target}** — *${step.issue}*: ${step.recommendation}`
      );
    }
    lines.push('');

    lines.push('## 5. Analytical Objectives & Ranked ML Algorithms');
    analysis.analyticalObjectives.forEach((obj, idx) => {
      lines.push(`### ${idx + 1}. ${obj.objectiveTitle} (${obj.problemCategory})`);
      lines.push(`- **Target Variable:** ${obj.targetVariable}`);
      lines.push(`- **Input Variables:** ${obj.inputVariables.join(', ') || 'N/A'}`);
      if (obj.excludedVariables.length > 0) {
        lines.push(`- **Excluded Variables:** ${obj.excludedVariables.join(', ')}`);
      }
      lines.push(`- **Rationale:** ${obj.objectiveRationale}`);
      lines.push(`- **Best-Suited Algorithm:** ${obj.bestSuitedAlgorithm}`);
      lines.push(`- **Justification:** ${obj.bestAlgorithmJustification}`);
      lines.push('');
      lines.push('**Ranked Candidates:**');
      for (const alg of obj.rankedAlgorithms) {
        lines.push(`${alg.rank}. **${alg.algorithmName}** (${alg.family}) — ${alg.fitRationale}`);
      }
      lines.push('');
    });

    lines.push('## 6. Statistical & Analytical Techniques');
    for (const tech of analysis.statisticalTechniques) {
      lines.push(
        `- **${tech.techniqueName}** (Columns: ${tech.applicableColumns.join(', ')}): ${tech.purpose} *Insight:* ${tech.expectedInsight}`
      );
    }
    lines.push('');

    lines.push('## 7. Business Applications, Expected Outcomes & Limitations');
    lines.push('### Business Applications');
    for (const app of analysis.businessImpact.businessApplications) {
      lines.push(`- **${app.useCase}** (${app.stakeholder}): ${app.decisionSupported}`);
    }
    lines.push('');
    lines.push('### Expected Outcomes');
    for (const outcome of analysis.businessImpact.expectedOutcomes) {
      lines.push(`- ${outcome}`);
    }
    lines.push('');
    lines.push('### Limitations & Risks');
    for (const risk of analysis.businessImpact.limitationsAndRisks) {
      lines.push(`- ${risk}`);
    }
  }

  return lines.join('\n');
}

/**
 * Deterministic anti-fabrication check for Resume Optimizer & Cover Letter outputs.
 * Flags newly introduced technical terms, certifications, or quantified numbers
 * that did not appear in the candidate's verified source resume.
 */

const KNOWN_TECH_AND_CERT_PATTERNS = [
  'kubernetes',
  'docker',
  'terraform',
  'aws',
  'gcp',
  'azure',
  'graphql',
  'opentelemetry',
  'datadog',
  'kafka',
  'redis',
  'mongodb',
  'postgresql',
  'mysql',
  'python',
  'golang',
  'rust',
  'java',
  'spring',
  'nextjs',
  'next.js',
  'react',
  'vue',
  'angular',
  'svelte',
  'typescript',
  'playwright',
  'cypress',
  'jest',
  'vitest',
  'figma',
  'pmp',
  'scrum',
  'cissp',
  'cka',
  'aws certified',
  'tensorflow',
  'pytorch',
  'langchain',
  'spark',
  'airflow',
  'snowflake',
  'sap',
  'salesforce'
];

export interface FabricationCheckResult {
  hasPotentialFabrication: boolean;
  flaggedTokens: string[];
  flaggedMetrics: string[];
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9.+%#\s-]/g, ' ');
}

export function detectFabricatedTokens(
  sourceResumeText: string,
  generatedText: string
): FabricationCheckResult {
  const sourceNorm = ` ${normalize(sourceResumeText)} `;
  const genNorm = ` ${normalize(generatedText)} `;

  const flaggedTokens: string[] = [];
  for (const term of KNOWN_TECH_AND_CERT_PATTERNS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
    if (regex.test(genNorm) && !regex.test(sourceNorm)) {
      flaggedTokens.push(term);
    }
  }

  // Detect newly introduced concrete percentage/currency/multiplier metrics (e.g., 45%, $2M, 3x)
  const metricRegex = /\b\d+(?:\.\d+)?(?:\s?%|\+|(?:x|k|m|b)\b)|\$\d[\d,.]*(?:[kmb]\b)?/gi;
  const sourceMetrics = new Set(
    (sourceResumeText.match(metricRegex) ?? []).map((m) => m.toLowerCase().replace(/\s+/g, ''))
  );
  const generatedMetrics = (generatedText.match(metricRegex) ?? []).map((m) =>
    m.toLowerCase().replace(/\s+/g, '')
  );

  const flaggedMetrics = Array.from(
    new Set(generatedMetrics.filter((m) => !sourceMetrics.has(m)))
  );

  return {
    hasPotentialFabrication: flaggedTokens.length > 0 || flaggedMetrics.length > 0,
    flaggedTokens,
    flaggedMetrics
  };
}

import { DEFAULT_MATCH_WEIGHTS, type MatchWeights } from '@/types/database';

export interface MatchCategoryEvidence {
  matchedTechCount: number;
  partialTechCount: number;
  missingTechCount: number;
  candidateYears: number;
  requiredYears: number;
  educationMatch: 'full' | 'partial' | 'missing' | 'not_specified';
  relevantProjectsCount: number;
  expectedProjectsCount: number;
  matchedCertsCount: number;
  requiredCertsCount: number;
  matchedKeywordsCount: number;
  totalKeywordsCount: number;
}

export interface DeterministicMatchResult {
  compatibilityScore: number;
  categoryScores: {
    technicalSkills: number;
    experience: number;
    education: number;
    projects: number;
    certifications: number;
  };
  keywordCoveragePct: number;
  weightsUsed: MatchWeights;
}

export function validateMatchWeights(weights: MatchWeights): { valid: boolean; sum: number } {
  const values = [
    weights.technicalSkills,
    weights.experience,
    weights.education,
    weights.projects,
    weights.certifications
  ];
  const allValid = values.every((v) => Number.isFinite(v) && v >= 0 && v <= 100);
  const sum = values.reduce((acc, v) => acc + v, 0);
  return { valid: allValid && sum === 100, sum };
}

function clampPct(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

/**
 * Deterministic compatibility score calculator.
 * AI extracts evidence only; all percentages are computed transparently in TypeScript.
 */
export function calculateDeterministicMatch(
  evidence: MatchCategoryEvidence,
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS
): DeterministicMatchResult {
  const { valid, sum } = validateMatchWeights(weights);
  if (!valid) {
    throw new Error(`Match weights must be non-negative and sum to 100 (received sum=${sum}).`);
  }

  // 1. Technical skills: full match = 1.0, partial = 0.5
  const totalTech =
    evidence.matchedTechCount + evidence.partialTechCount + evidence.missingTechCount;
  const technicalSkills =
    totalTech === 0
      ? 100
      : clampPct(
          ((evidence.matchedTechCount + evidence.partialTechCount * 0.5) / totalTech) * 100
        );

  // 2. Experience alignment
  const experience =
    evidence.requiredYears <= 0
      ? evidence.candidateYears > 0
        ? 100
        : 75
      : clampPct((Math.min(evidence.candidateYears, evidence.requiredYears) / evidence.requiredYears) * 100);

  // 3. Education alignment
  const educationMap: Record<MatchCategoryEvidence['educationMatch'], number> = {
    full: 100,
    not_specified: 100,
    partial: 65,
    missing: 20
  };
  const education = educationMap[evidence.educationMatch];

  // 4. Relevant projects
  const expectedProjects = Math.max(1, evidence.expectedProjectsCount);
  const projects = clampPct(
    (Math.min(evidence.relevantProjectsCount, expectedProjects) / expectedProjects) * 100
  );

  // 5. Certifications (if JD specifies none, do not penalize candidate)
  const certifications =
    evidence.requiredCertsCount <= 0
      ? 100
      : clampPct(
          (Math.min(evidence.matchedCertsCount, evidence.requiredCertsCount) /
            evidence.requiredCertsCount) *
            100
        );

  const weighted =
    (technicalSkills * weights.technicalSkills +
      experience * weights.experience +
      education * weights.education +
      projects * weights.projects +
      certifications * weights.certifications) /
    100;

  const keywordCoveragePct =
    evidence.totalKeywordsCount <= 0
      ? technicalSkills
      : clampPct((evidence.matchedKeywordsCount / evidence.totalKeywordsCount) * 100);

  return {
    compatibilityScore: clampPct(weighted),
    categoryScores: {
      technicalSkills,
      experience,
      education,
      projects,
      certifications
    },
    keywordCoveragePct,
    weightsUsed: { ...weights }
  };
}

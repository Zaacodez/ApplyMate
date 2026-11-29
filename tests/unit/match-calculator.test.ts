import { describe, expect, it } from 'vitest';
import {
  calculateDeterministicMatch,
  validateMatchWeights
} from '@/lib/scoring/match-calculator';
import { DEFAULT_MATCH_WEIGHTS } from '@/types/database';

describe('Deterministic Job Match Scoring Engine', () => {
  it('validates that default weights sum to 100%', () => {
    expect(validateMatchWeights(DEFAULT_MATCH_WEIGHTS)).toEqual({ valid: true, sum: 100 });
  });

  it('rejects weights that do not sum to 100%', () => {
    expect(() =>
      calculateDeterministicMatch(
        {
          matchedTechCount: 5,
          partialTechCount: 0,
          missingTechCount: 0,
          candidateYears: 3,
          requiredYears: 3,
          educationMatch: 'full',
          relevantProjectsCount: 2,
          expectedProjectsCount: 2,
          matchedCertsCount: 0,
          requiredCertsCount: 0,
          matchedKeywordsCount: 10,
          totalKeywordsCount: 10
        },
        { technicalSkills: 50, experience: 30, education: 10, projects: 5, certifications: 10 }
      )
    ).toThrow(/sum to 100/);
  });

  it('calculates exact deterministic score with partial skills credit (0.5)', () => {
    const res = calculateDeterministicMatch(
      {
        matchedTechCount: 6,
        partialTechCount: 2,
        missingTechCount: 2,
        candidateYears: 4,
        requiredYears: 5,
        educationMatch: 'full',
        relevantProjectsCount: 1,
        expectedProjectsCount: 2,
        matchedCertsCount: 0,
        requiredCertsCount: 1,
        matchedKeywordsCount: 7,
        totalKeywordsCount: 10
      },
      DEFAULT_MATCH_WEIGHTS
    );

    // Tech: (6 + 1)/10 = 70%; Exp: 4/5 = 80%; Edu: 100%; Proj: 50%; Cert: 0%
    // Weighted: 70*0.4 + 80*0.25 + 100*0.15 + 50*0.15 + 0*0.05 = 28 + 20 + 15 + 7.5 + 0 = 70.5 -> 71
    expect(res.categoryScores).toEqual({
      technicalSkills: 70,
      experience: 80,
      education: 100,
      projects: 50,
      certifications: 0
    });
    expect(res.compatibilityScore).toBe(71);
    expect(res.keywordCoveragePct).toBe(70);
  });

  it('does not penalize candidate when JD specifies zero certifications', () => {
    const res = calculateDeterministicMatch({
      matchedTechCount: 4,
      partialTechCount: 0,
      missingTechCount: 0,
      candidateYears: 3,
      requiredYears: 2,
      educationMatch: 'not_specified',
      relevantProjectsCount: 2,
      expectedProjectsCount: 2,
      matchedCertsCount: 0,
      requiredCertsCount: 0,
      matchedKeywordsCount: 8,
      totalKeywordsCount: 8
    });

    expect(res.compatibilityScore).toBe(100);
    expect(res.categoryScores.certifications).toBe(100);
  });
});

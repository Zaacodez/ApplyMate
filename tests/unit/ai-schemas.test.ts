import { describe, expect, it } from 'vitest';
import {
  jobMatchEvidenceOutputSchema,
  resumeAnalysisOutputSchema,
  interviewTurnOutputSchema
} from '@/lib/ai/schemas';

describe('Centralized AI Output Zod Schemas', () => {
  it('rejects out-of-range scores in resume analysis output', () => {
    const res = resumeAnalysisOutputSchema.safeParse({
      parsedResume: { personalInfo: {} },
      overallScore: 145,
      clarityScore: 80,
      structureScore: 80,
      keywordScore: 80,
      sectionAssessments: [],
      strengths: [],
      weaknesses: [],
      weakBullets: [],
      missingInfo: [],
      recommendations: []
    });
    expect(res.success).toBe(false);
  });

  it('validates structured job match evidence without requiring an AI-invented score', () => {
    const res = jobMatchEvidenceOutputSchema.safeParse({
      jdAnalysis: {
        requiredQualifications: ['3+ yrs React'],
        preferredQualifications: [],
        technicalSkills: ['TypeScript', 'React'],
        softSkills: ['Communication'],
        minYearsExperience: 3,
        educationRequirements: ['BSc Computer Science'],
        responsibilities: ['Build UI'],
        keywords: ['Next.js'],
        certifications: []
      },
      matchedSkills: [
        { skill: 'TypeScript', resumeEvidence: '4 yrs TS', jdEvidence: 'TypeScript required' }
      ],
      partialSkills: [],
      missingSkills: [{ skill: 'GraphQL', jdEvidence: 'GraphQL APIs', required: false }],
      candidateYears: 4,
      requiredYears: 3,
      experienceSummary: 'Exceeds required years.',
      educationMatch: 'full',
      relevantProjectsCount: 2,
      expectedProjectsCount: 2,
      matchedCertsCount: 0,
      requiredCertsCount: 0,
      matchedKeywordsCount: 1,
      totalKeywordsCount: 1,
      extractedEvidence: [
        {
          category: 'Skills',
          jdRequirement: 'TypeScript',
          resumeProof: '4 yrs TS',
          status: 'matched'
        }
      ],
      aiInterpretation: {
        summary: 'Strong frontend match.',
        potentialWeaknesses: ['No GraphQL evidence']
      },
      recommendations: ['Highlight REST/API typing experience']
    });
    expect(res.success).toBe(true);
  });

  it('validates interview turn rubric scores strictly between 0 and 100', () => {
    const bad = interviewTurnOutputSchema.safeParse({
      scores: {
        technicalAccuracy: -5,
        relevance: 80,
        communication: 80,
        clarity: 80,
        completeness: 80,
        problemSolving: 80
      },
      feedback: 'Good',
      strengths: [],
      improvements: [],
      suggestedAnswer: 'Sample',
      nextQuestion: null
    });
    expect(bad.success).toBe(false);
  });
});

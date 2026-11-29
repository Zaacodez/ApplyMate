import { z } from 'zod';

export const parsedResumeSchema = z.object({
  personalInfo: z.object({
    fullName: z.string().default(''),
    email: z.string().default(''),
    phone: z.string().default(''),
    location: z.string().default(''),
    links: z.array(z.string()).default([])
  }),
  summary: z.string().default(''),
  workExperience: z
    .array(
      z.object({
        company: z.string(),
        role: z.string(),
        startDate: z.string().default(''),
        endDate: z.string().default(''),
        bullets: z.array(z.string()).default([])
      })
    )
    .default([]),
  education: z
    .array(
      z.object({
        institution: z.string(),
        degree: z.string().default(''),
        field: z.string().default(''),
        graduationYear: z.string().default('')
      })
    )
    .default([]),
  technicalSkills: z.array(z.string()).default([]),
  softSkills: z.array(z.string()).default([]),
  certifications: z
    .array(
      z.object({
        name: z.string(),
        issuer: z.string().default(''),
        year: z.string().default('')
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().default(''),
        technologies: z.array(z.string()).default([])
      })
    )
    .default([]),
  languages: z.array(z.string()).default([]),
  totalYearsExperience: z.number().min(0).max(60).default(0)
});

export const resumeAnalysisOutputSchema = z.object({
  parsedResume: parsedResumeSchema,
  overallScore: z.number().int().min(0).max(100),
  clarityScore: z.number().int().min(0).max(100),
  structureScore: z.number().int().min(0).max(100),
  keywordScore: z.number().int().min(0).max(100),
  sectionAssessments: z.array(
    z.object({
      section: z.string(),
      score: z.number().int().min(0).max(100),
      status: z.enum(['strong', 'needs_work', 'missing']),
      feedback: z.string()
    })
  ),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  weakBullets: z.array(
    z.object({
      section: z.string(),
      original: z.string(),
      issue: z.string(),
      direction: z.string()
    })
  ),
  missingInfo: z.array(z.string()),
  recommendations: z.array(
    z.object({
      priority: z.enum(['high', 'medium', 'low']),
      title: z.string(),
      detail: z.string()
    })
  )
});

export const jobAnalysisOutputSchema = z.object({
  requiredQualifications: z.array(z.string()).default([]),
  preferredQualifications: z.array(z.string()).default([]),
  technicalSkills: z.array(z.string()).default([]),
  softSkills: z.array(z.string()).default([]),
  minYearsExperience: z.number().min(0).max(40).default(0),
  educationRequirements: z.array(z.string()).default([]),
  responsibilities: z.array(z.string()).default([]),
  keywords: z.array(z.string()).default([]),
  certifications: z.array(z.string()).default([])
});

/**
 * Intentionally omits compatibilityScore so deterministic TypeScript code computes it.
 */
export const jobMatchEvidenceOutputSchema = z.object({
  jdAnalysis: jobAnalysisOutputSchema,
  matchedSkills: z.array(
    z.object({
      skill: z.string(),
      resumeEvidence: z.string(),
      jdEvidence: z.string()
    })
  ),
  partialSkills: z.array(
    z.object({
      skill: z.string(),
      resumeEvidence: z.string(),
      jdEvidence: z.string(),
      gap: z.string()
    })
  ),
  missingSkills: z.array(
    z.object({
      skill: z.string(),
      jdEvidence: z.string(),
      required: z.boolean()
    })
  ),
  candidateYears: z.number().min(0).max(60),
  requiredYears: z.number().min(0).max(40),
  experienceSummary: z.string(),
  educationMatch: z.enum(['full', 'partial', 'missing', 'not_specified']),
  relevantProjectsCount: z.number().int().min(0).max(20),
  expectedProjectsCount: z.number().int().min(1).max(10).default(2),
  matchedCertsCount: z.number().int().min(0).max(20),
  requiredCertsCount: z.number().int().min(0).max(20),
  matchedKeywordsCount: z.number().int().min(0),
  totalKeywordsCount: z.number().int().min(0),
  extractedEvidence: z.array(
    z.object({
      category: z.string(),
      jdRequirement: z.string(),
      resumeProof: z.string(),
      status: z.enum(['matched', 'partial', 'missing'])
    })
  ),
  aiInterpretation: z.object({
    summary: z.string(),
    potentialWeaknesses: z.array(z.string())
  }),
  recommendations: z.array(z.string())
});

export const resumeOptimizationOutputSchema = z.object({
  suggestions: z.array(
    z.object({
      id: z.string(),
      section: z.string(),
      category: z.enum(['summary', 'experience', 'project', 'keywords']),
      before: z.string(),
      after: z.string(),
      reason: z.string(),
      actionVerbsUsed: z.array(z.string()).default([])
    })
  )
});

export const coverLetterOutputSchema = z.object({
  sections: z.array(
    z.object({
      key: z.enum(['opening', 'body_1', 'body_2', 'closing']),
      label: z.string(),
      content: z.string(),
      evidenceUsed: z.array(z.string()).default([])
    })
  )
});

export const interviewStartOutputSchema = z.object({
  introduction: z.string(),
  firstQuestion: z.string(),
  questionCategory: z.string()
});

export const interviewCriteriaSchema = z.object({
  technicalAccuracy: z.number().int().min(0).max(100),
  relevance: z.number().int().min(0).max(100),
  communication: z.number().int().min(0).max(100),
  clarity: z.number().int().min(0).max(100),
  completeness: z.number().int().min(0).max(100),
  problemSolving: z.number().int().min(0).max(100)
});

export const interviewTurnOutputSchema = z.object({
  scores: interviewCriteriaSchema,
  feedback: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  suggestedAnswer: z.string(),
  nextQuestion: z.string().nullable(),
  nextQuestionCategory: z.string().default('followup'),
  isFollowup: z.boolean().default(false)
});

export const interviewReportOutputSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  criteriaScores: interviewCriteriaSchema,
  summary: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  studyTopics: z.array(z.string())
});

export const careerIntelligenceOutputSchema = z.object({
  readinessScore: z.number().int().min(0).max(100),
  readinessSummary: z.string(),
  skillGaps: z.array(
    z.object({
      skill: z.string(),
      currentLevel: z.number().int().min(0).max(100),
      targetLevel: z.number().int().min(0).max(100),
      evidenceNote: z.string()
    })
  ),
  recommendedSkills: z.array(
    z.object({
      skill: z.string(),
      priority: z.enum(['high', 'medium', 'low']),
      reason: z.string()
    })
  ),
  roadmapTitle: z.string(),
  milestones: z.array(
    z.object({
      id: z.string(),
      phase: z.string(),
      title: z.string(),
      description: z.string(),
      resources: z.array(z.string()).default([])
    })
  ),
  portfolioProjects: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      targetGap: z.string(),
      deliverables: z.array(z.string()).default([])
    })
  ),
  progressionPaths: z.array(
    z.object({
      role: z.string(),
      timeframe: z.string(),
      requirements: z.array(z.string()).default([])
    })
  ),
  marketPrep: z.array(z.string()),
  evidenceSources: z.array(z.string())
});

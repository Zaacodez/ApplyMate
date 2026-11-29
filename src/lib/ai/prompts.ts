import type { AppLanguage, InterviewDifficulty, InterviewType } from '@/types/database';

function langInstruction(language: AppLanguage): string {
  return language === 'id'
    ? 'Respond entirely in natural, professional Bahasa Indonesia (keep universal technical acronyms like React, TypeScript, SQL, API in English).'
    : 'Respond entirely in clear, professional English.';
}

export function buildResumeAnalysisPrompt(rawResumeText: string, language: AppLanguage): string {
  return `You are a senior career advisor and technical recruiter auditing a candidate resume.
${langInstruction(language)}

STRICT RULES:
1. Extract ONLY facts actually written in the resume. Never invent skills, degrees, dates, or metrics.
2. NEVER claim or predict guaranteed ATS acceptance or hiring outcomes.
3. Evaluate clarity, structure, completeness, keyword coverage, missing information, and weak bullet points honestly.
4. Return valid JSON matching the exact requested schema.

REQUIRED JSON SHAPE:
{
  "parsedResume": {
    "personalInfo": { "fullName": "", "email": "", "phone": "", "location": "", "links": [] },
    "summary": "",
    "workExperience": [{ "company": "", "role": "", "startDate": "", "endDate": "", "bullets": [] }],
    "education": [{ "institution": "", "degree": "", "field": "", "graduationYear": "" }],
    "technicalSkills": [],
    "softSkills": [],
    "certifications": [{ "name": "", "issuer": "", "year": "" }],
    "projects": [{ "name": "", "description": "", "technologies": [] }],
    "languages": [],
    "totalYearsExperience": 0
  },
  "overallScore": 0,
  "clarityScore": 0,
  "structureScore": 0,
  "keywordScore": 0,
  "sectionAssessments": [{ "section": "", "score": 0, "status": "strong|needs_work|missing", "feedback": "" }],
  "strengths": [],
  "weaknesses": [],
  "weakBullets": [{ "section": "", "original": "", "issue": "", "direction": "" }],
  "missingInfo": [],
  "recommendations": [{ "priority": "high|medium|low", "title": "", "detail": "" }]
}

RESUME TEXT:
"""
${rawResumeText.slice(0, 18000)}
"""`;
}

export function buildJobMatchEvidencePrompt(
  resumeText: string,
  jobDescription: string,
  language: AppLanguage
): string {
  return `You are an objective hiring analyst extracting verifiable evidence between a candidate resume and a job description.
${langInstruction(language)}

STRICT RULES:
1. Do NOT invent or output an overall compatibility percentage — the host application calculates it deterministically.
2. Separate direct verbatim evidence (quotes from the JD and the Resume) from AI interpretation.
3. Never invent skills or experience missing from the resume.
4. Return valid JSON matching the exact schema below.

REQUIRED JSON SHAPE:
{
  "jdAnalysis": {
    "requiredQualifications": [],
    "preferredQualifications": [],
    "technicalSkills": [],
    "softSkills": [],
    "minYearsExperience": 0,
    "educationRequirements": [],
    "responsibilities": [],
    "keywords": [],
    "certifications": []
  },
  "matchedSkills": [{ "skill": "", "resumeEvidence": "", "jdEvidence": "" }],
  "partialSkills": [{ "skill": "", "resumeEvidence": "", "jdEvidence": "", "gap": "" }],
  "missingSkills": [{ "skill": "", "jdEvidence": "", "required": true }],
  "candidateYears": 0,
  "requiredYears": 0,
  "experienceSummary": "",
  "educationMatch": "full|partial|missing|not_specified",
  "relevantProjectsCount": 0,
  "expectedProjectsCount": 2,
  "matchedCertsCount": 0,
  "requiredCertsCount": 0,
  "matchedKeywordsCount": 0,
  "totalKeywordsCount": 0,
  "extractedEvidence": [{ "category": "", "jdRequirement": "", "resumeProof": "", "status": "matched|partial|missing" }],
  "aiInterpretation": { "summary": "", "potentialWeaknesses": [] },
  "recommendations": []
}

RESUME TEXT:
"""
${resumeText.slice(0, 12000)}
"""

JOB DESCRIPTION:
"""
${jobDescription.slice(0, 12000)}
"""`;
}

export function buildResumeOptimizationPrompt(
  resumeText: string,
  targetJobDescription: string | null,
  language: AppLanguage
): string {
  return `You are an ethical senior resume editor helping a candidate communicate their existing achievements more clearly.
${langInstruction(language)}

CRITICAL ANTI-FABRICATION RULES:
1. NEVER fabricate experience, skills, tools, certifications, employers, degrees, or numerical metrics.
2. Only improve wording, clarity, active verbs, and honest placement of skills already present in the source resume.
3. If a bullet would benefit from a metric not found in the resume, insert a clear placeholder such as "[add verified metric]" instead of inventing a number.
4. Provide 4 to 7 high-impact before-and-after suggestions covering summary, work experience, and projects.

REQUIRED JSON SHAPE:
{
  "suggestions": [
    {
      "id": "s1",
      "section": "",
      "category": "summary|experience|project|keywords",
      "before": "exact original sentence or bullet",
      "after": "improved truthful rewrite",
      "reason": "why this rewrite is stronger",
      "actionVerbsUsed": []
    }
  ]
}

SOURCE RESUME:
"""
${resumeText.slice(0, 14000)}
"""
${
  targetJobDescription
    ? `\nTARGET JOB DESCRIPTION (for truthful keyword alignment only — never add skills the candidate lacks):\n"""\n${targetJobDescription.slice(0, 8000)}\n"""`
    : ''
}`;
}

export function buildCoverLetterPrompt(params: {
  resumeText: string;
  companyName: string;
  positionTitle: string;
  jobDescription: string;
  tone: string;
  additionalContext: string;
  language: AppLanguage;
  sectionToRegenerate?: string;
}): string {
  return `You are a professional career writer drafting a personalized, strictly truthful cover letter.
${langInstruction(params.language)}

STRICT RULES:
1. Ground every skill, project, employer, and metric strictly in the supplied candidate resume.
2. NEVER fabricate experience, degrees, certifications, or numbers.
3. Writing tone: ${params.tone}.
${params.sectionToRegenerate ? `4. Focus on freshly rewriting section "${params.sectionToRegenerate}" while keeping the remaining sections cohesive.` : ''}

REQUIRED JSON SHAPE:
{
  "sections": [
    { "key": "opening", "label": "Opening", "content": "", "evidenceUsed": [] },
    { "key": "body_1", "label": "Relevant Experience", "content": "", "evidenceUsed": [] },
    { "key": "body_2", "label": "Value & Alignment", "content": "", "evidenceUsed": [] },
    { "key": "closing", "label": "Closing", "content": "", "evidenceUsed": [] }
  ]
}

COMPANY: ${params.companyName}
POSITION: ${params.positionTitle}
ADDITIONAL CONTEXT: ${params.additionalContext || 'None'}

CANDIDATE RESUME:
"""
${params.resumeText.slice(0, 10000)}
"""

JOB DESCRIPTION:
"""
${params.jobDescription.slice(0, 8000)}
"""`;
}

export function buildInterviewStartPrompt(params: {
  jobPosition: string;
  interviewType: InterviewType;
  difficulty: InterviewDifficulty;
  language: AppLanguage;
  resumeSummary?: string;
}): string {
  return `You are an experienced interviewer conducting a structured ${params.interviewType} interview for a ${params.difficulty}-level ${params.jobPosition} position.
${langInstruction(params.language)}

Ask ONLY ONE focused opening question after a brief, realistic welcome introduction.

REQUIRED JSON SHAPE:
{
  "introduction": "",
  "firstQuestion": "",
  "questionCategory": ""
}

${params.resumeSummary ? `CANDIDATE BACKGROUND SUMMARY:\n${params.resumeSummary.slice(0, 3000)}` : ''}`;
}

export function buildInterviewTurnPrompt(params: {
  jobPosition: string;
  interviewType: InterviewType;
  difficulty: InterviewDifficulty;
  language: AppLanguage;
  currentIndex: number;
  targetCount: number;
  transcript: Array<{ question: string; answer: string }>;
  latestQuestion: string;
  latestAnswer: string;
}): string {
  const isFinal = params.currentIndex >= params.targetCount;
  return `You are evaluating a candidate's response in a ${params.difficulty}-level ${params.interviewType} interview for ${params.jobPosition}.
${langInstruction(params.language)}

Evaluate the latest answer objectively across 6 criteria (0–100):
- technicalAccuracy, relevance, communication, clarity, completeness, problemSolving.
Provide concise feedback, strengths, improvements, and a realistic suggested stronger answer.
${
  isFinal
    ? 'This was the final question. Set "nextQuestion": null.'
    : `Generate ONE relevant follow-up or next question (${params.currentIndex + 1} of ${params.targetCount}).`
}

REQUIRED JSON SHAPE:
{
  "scores": {
    "technicalAccuracy": 0,
    "relevance": 0,
    "communication": 0,
    "clarity": 0,
    "completeness": 0,
    "problemSolving": 0
  },
  "feedback": "",
  "strengths": [],
  "improvements": [],
  "suggestedAnswer": "",
  "nextQuestion": ${isFinal ? 'null' : '""'},
  "nextQuestionCategory": "",
  "isFollowup": true
}

PRIOR CONTEXT:
${JSON.stringify(params.transcript.slice(-4))}

LATEST QUESTION: ${params.latestQuestion}
CANDIDATE ANSWER: ${params.latestAnswer.slice(0, 5000)}`;
}

export function buildInterviewReportPrompt(params: {
  jobPosition: string;
  interviewType: InterviewType;
  difficulty: InterviewDifficulty;
  language: AppLanguage;
  qaHistory: Array<{ question: string; answer: string; scores: Record<string, number> }>;
}): string {
  return `Synthesize an honest, structured post-interview evaluation report for a ${params.difficulty}-level ${params.interviewType} interview (${params.jobPosition}).
${langInstruction(params.language)}

REQUIRED JSON SHAPE:
{
  "overallScore": 0,
  "criteriaScores": {
    "technicalAccuracy": 0,
    "relevance": 0,
    "communication": 0,
    "clarity": 0,
    "completeness": 0,
    "problemSolving": 0
  },
  "summary": "",
  "strengths": [],
  "weaknesses": [],
  "studyTopics": []
}

SESSION Q&A HISTORY:
${JSON.stringify(params.qaHistory)}`;
}

export function buildCareerIntelligencePrompt(params: {
  targetCareerPath: string;
  language: AppLanguage;
  userContextJson: string;
}): string {
  return `You are a pragmatic career strategist analyzing a user's real resume, skills, projects, education, certifications, and application history.
${langInstruction(params.language)}

STRICT RULES:
1. Ground EVERY insight and gap explicitly in the provided user context. Cite which inputs informed your output in "evidenceSources".
2. NEVER promise guaranteed hiring outcomes, salary leaps, or speculative job market guarantees.
3. Provide 4 to 6 actionable learning roadmap milestones and 2 to 3 targeted portfolio project ideas.

REQUIRED JSON SHAPE:
{
  "readinessScore": 0,
  "readinessSummary": "",
  "skillGaps": [{ "skill": "", "currentLevel": 0, "targetLevel": 0, "evidenceNote": "" }],
  "recommendedSkills": [{ "skill": "", "priority": "high|medium|low", "reason": "" }],
  "roadmapTitle": "",
  "milestones": [{ "id": "m1", "phase": "Weeks 1-2", "title": "", "description": "", "resources": [] }],
  "portfolioProjects": [{ "title": "", "description": "", "targetGap": "", "deliverables": [] }],
  "progressionPaths": [{ "role": "", "timeframe": "", "requirements": [] }],
  "marketPrep": [],
  "evidenceSources": []
}

TARGET CAREER PATH: ${params.targetCareerPath}
USER PROFILE & HISTORY:
${params.userContextJson.slice(0, 14000)}`;
}

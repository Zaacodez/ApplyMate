import { NextResponse, after, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { AIServiceError, generateStructuredJSON } from '@/lib/ai/client';
import { buildJobMatchEvidencePrompt } from '@/lib/ai/prompts';
import { jobMatchEvidenceOutputSchema } from '@/lib/ai/schemas';
import {
  calculateDeterministicMatch,
  validateMatchWeights
} from '@/lib/scoring/match-calculator';
import { dispatchAutomationEvent } from '@/services/automation.service';
import { DEFAULT_MATCH_WEIGHTS } from '@/types/database';

const weightsSchema = z.object({
  technicalSkills: z.number().int().min(0).max(100),
  experience: z.number().int().min(0).max(100),
  education: z.number().int().min(0).max(100),
  projects: z.number().int().min(0).max(100),
  certifications: z.number().int().min(0).max(100)
});

const matchRequestSchema = z.object({
  resumeVersionId: z.string().uuid(),
  jobDescriptionId: z.string().uuid().optional(),
  companyName: z.string().max(140).optional(),
  positionTitle: z.string().min(2).max(160).optional(),
  jobUrl: z.string().max(500).optional(),
  rawDescription: z.string().min(40).max(15000).optional(),
  weights: weightsSchema.default(DEFAULT_MATCH_WEIGHTS),
  language: z.enum(['en', 'id']).default('en')
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ matches: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error: dbErr } = await supabase
    .from('job_matches')
    .select('*, job_descriptions(company_name, position_title)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(25);

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });
  return NextResponse.json({ matches: data ?? [] });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = matchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid matching parameters.', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { valid, sum } = validateMatchWeights(parsed.data.weights);
  if (!valid) {
    return NextResponse.json(
      { error: `Scoring weights must sum to 100% (currently ${sum}%).` },
      { status: 400 }
    );
  }

  // Load resume version
  const { data: version, error: verErr } = await supabase
    .from('resume_versions')
    .select('id, raw_text')
    .eq('id', parsed.data.resumeVersionId)
    .eq('user_id', user.id)
    .single();

  if (verErr || !version) {
    return NextResponse.json({ error: 'Selected resume version not found.' }, { status: 404 });
  }

  // Resolve or create job description
  let jobId = parsed.data.jobDescriptionId;
  let jdText = parsed.data.rawDescription ?? '';

  if (jobId) {
    const { data: existingJob } = await supabase
      .from('job_descriptions')
      .select('id, raw_description')
      .eq('id', jobId)
      .eq('user_id', user.id)
      .single();
    if (!existingJob) {
      return NextResponse.json({ error: 'Job description not found.' }, { status: 404 });
    }
    jdText = existingJob.raw_description;
  } else {
    if (!jdText || !parsed.data.positionTitle) {
      return NextResponse.json(
        { error: 'Position title and job description text are required.' },
        { status: 400 }
      );
    }
    const { data: createdJob, error: jobErr } = await supabase
      .from('job_descriptions')
      .insert({
        user_id: user.id,
        company_name: parsed.data.companyName ?? '',
        position_title: parsed.data.positionTitle,
        job_url: parsed.data.jobUrl ?? '',
        raw_description: jdText,
        language: parsed.data.language
      })
      .select('id')
      .single();

    if (jobErr || !createdJob) {
      return NextResponse.json({ error: jobErr?.message ?? 'Failed to save job.' }, { status: 500 });
    }
    jobId = createdJob.id;

    after(async () => {
      await dispatchAutomationEvent({
        supabase,
        userId: user.id,
        triggerEvent: 'job_description.saved',
        actionType: 'offer_job_match',
        entityId: createdJob.id,
        language: parsed.data.language
      });
    });
  }

  try {
    // 1. AI extracts structured evidence only (no invented compatibility percentage)
    const aiEvidence = await generateStructuredJSON({
      supabase,
      userId: user.id,
      module: 'job_matcher',
      prompt: buildJobMatchEvidencePrompt(version.raw_text, jdText, parsed.data.language),
      schema: jobMatchEvidenceOutputSchema
    });

    // Save extracted JD structure back onto job_descriptions
    await supabase
      .from('job_descriptions')
      .update({ extracted_data: aiEvidence.jdAnalysis })
      .eq('id', jobId)
      .eq('user_id', user.id);

    // 2. Deterministic TypeScript scoring calculation
    const deterministic = calculateDeterministicMatch(
      {
        matchedTechCount: aiEvidence.matchedSkills.length,
        partialTechCount: aiEvidence.partialSkills.length,
        missingTechCount: aiEvidence.missingSkills.length,
        candidateYears: aiEvidence.candidateYears,
        requiredYears: aiEvidence.requiredYears,
        educationMatch: aiEvidence.educationMatch,
        relevantProjectsCount: aiEvidence.relevantProjectsCount,
        expectedProjectsCount: aiEvidence.expectedProjectsCount,
        matchedCertsCount: aiEvidence.matchedCertsCount,
        requiredCertsCount: aiEvidence.requiredCertsCount,
        matchedKeywordsCount: aiEvidence.matchedKeywordsCount,
        totalKeywordsCount: aiEvidence.totalKeywordsCount
      },
      parsed.data.weights
    );

    const { data: matchRow, error: saveErr } = await supabase
      .from('job_matches')
      .insert({
        user_id: user.id,
        resume_version_id: version.id,
        job_description_id: jobId,
        weights_used: deterministic.weightsUsed,
        compatibility_score: deterministic.compatibilityScore,
        category_scores: deterministic.categoryScores,
        matched_skills: aiEvidence.matchedSkills,
        partial_skills: aiEvidence.partialSkills,
        missing_skills: aiEvidence.missingSkills,
        experience_alignment: {
          candidateYears: aiEvidence.candidateYears,
          requiredYears: aiEvidence.requiredYears,
          summary: aiEvidence.experienceSummary
        },
        keyword_coverage_pct: deterministic.keywordCoveragePct,
        extracted_evidence: aiEvidence.extractedEvidence,
        ai_interpretation: aiEvidence.aiInterpretation,
        recommendations: aiEvidence.recommendations,
        language: parsed.data.language
      })
      .select('*, job_descriptions(company_name, position_title)')
      .single();

    if (saveErr || !matchRow) {
      return NextResponse.json({ error: saveErr?.message ?? 'Failed to save match.' }, { status: 500 });
    }

    return NextResponse.json({ match: matchRow }, { status: 201 });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    const msg = err instanceof Error ? err.message : 'Job matching failed.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

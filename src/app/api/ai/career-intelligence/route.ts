import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { AIServiceError, generateStructuredJSON } from '@/lib/ai/client';
import { buildCareerIntelligencePrompt } from '@/lib/ai/prompts';
import { careerIntelligenceOutputSchema } from '@/lib/ai/schemas';

const generateSchema = z.object({
  targetCareerPath: z.string().min(2).max(160),
  resumeVersionId: z.string().uuid().optional().nullable(),
  language: z.enum(['en', 'id']).default('en')
});

const patchRoadmapSchema = z.object({
  roadmapId: z.string().uuid(),
  milestoneId: z.string().min(1),
  completed: z.boolean()
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ insights: [], roadmaps: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: insights }, { data: roadmaps }] = await Promise.all([
    supabase
      .from('career_insights')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('learning_roadmaps')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(10)
  ]);

  return NextResponse.json({ insights: insights ?? [], roadmaps: roadmaps ?? [] });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Target career path is required.' }, { status: 400 });
  }

  // Gather REAL user data from DB to ground recommendations
  const [{ data: profile }, { data: skills }, { data: applications }, { data: matches }] =
    await Promise.all([
      supabase.from('profiles').select('headline, target_role, experience_level, location').eq('id', user.id).maybeSingle(),
      supabase.from('resume_skills').select('name, category').eq('user_id', user.id).limit(80),
      supabase
        .from('job_applications')
        .select('company_name, position_title, status')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(20),
      supabase
        .from('job_matches')
        .select('compatibility_score, missing_skills, partial_skills')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10)
    ]);

  let resumeSnippet = '';
  let resolvedVersionId = parsed.data.resumeVersionId ?? null;
  if (resolvedVersionId) {
    const { data: ver } = await supabase
      .from('resume_versions')
      .select('id, raw_text, parsed_data')
      .eq('id', resolvedVersionId)
      .eq('user_id', user.id)
      .maybeSingle();
    resumeSnippet = ver?.raw_text?.slice(0, 6000) ?? '';
  } else {
    const { data: latestVer } = await supabase
      .from('resume_versions')
      .select('id, raw_text')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    resolvedVersionId = latestVer?.id ?? null;
    resumeSnippet = latestVer?.raw_text?.slice(0, 6000) ?? '';
  }

  const userContext = {
    profile: profile ?? {},
    extractedSkills: skills ?? [],
    recentApplications: applications ?? [],
    recentMatchGaps: matches ?? [],
    resumeExcerpt: resumeSnippet
  };

  try {
    const aiData = await generateStructuredJSON({
      supabase,
      userId: user.id,
      module: 'career_intelligence',
      prompt: buildCareerIntelligencePrompt({
        targetCareerPath: parsed.data.targetCareerPath,
        language: parsed.data.language,
        userContextJson: JSON.stringify(userContext)
      }),
      schema: careerIntelligenceOutputSchema
    });

    const { data: insight, error: insErr } = await supabase
      .from('career_insights')
      .insert({
        user_id: user.id,
        resume_version_id: resolvedVersionId,
        target_career_path: parsed.data.targetCareerPath,
        language: parsed.data.language,
        readiness_score: aiData.readinessScore,
        readiness_summary: aiData.readinessSummary,
        skill_gaps: aiData.skillGaps,
        recommended_skills: aiData.recommendedSkills,
        portfolio_projects: aiData.portfolioProjects,
        progression_paths: aiData.progressionPaths,
        market_prep: aiData.marketPrep,
        evidence_sources: aiData.evidenceSources
      })
      .select('*')
      .single();

    if (insErr || !insight) {
      return NextResponse.json({ error: insErr?.message ?? 'Could not save insights.' }, { status: 500 });
    }

    const milestonesWithFlag = aiData.milestones.map((m) => ({ ...m, completed: false }));
    const { data: roadmap } = await supabase
      .from('learning_roadmaps')
      .insert({
        user_id: user.id,
        career_insight_id: insight.id,
        title: aiData.roadmapTitle,
        target_role: parsed.data.targetCareerPath,
        milestones: milestonesWithFlag,
        progress_pct: 0
      })
      .select('*')
      .single();

    return NextResponse.json({ insight, roadmap }, { status: 201 });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    const msg = err instanceof Error ? err.message : 'Career analysis failed.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchRoadmapSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

  const { data: roadmap } = await supabase
    .from('learning_roadmaps')
    .select('*')
    .eq('id', parsed.data.roadmapId)
    .eq('user_id', user.id)
    .single();

  if (!roadmap) return NextResponse.json({ error: 'Roadmap not found' }, { status: 404 });

  const milestones = (roadmap.milestones as Array<{ id: string; completed: boolean }>).map((m) =>
    m.id === parsed.data.milestoneId ? { ...m, completed: parsed.data.completed } : m
  );
  const doneCount = milestones.filter((m) => m.completed).length;
  const progressPct = milestones.length > 0 ? Math.round((doneCount / milestones.length) * 100) : 0;

  const { data: updated, error: upErr } = await supabase
    .from('learning_roadmaps')
    .update({ milestones, progress_pct: progressPct })
    .eq('id', roadmap.id)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (upErr || !updated) {
    return NextResponse.json({ error: upErr?.message ?? 'Update failed' }, { status: 500 });
  }
  return NextResponse.json({ roadmap: updated });
}

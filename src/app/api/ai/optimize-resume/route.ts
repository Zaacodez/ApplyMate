import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { AIServiceError, generateStructuredJSON } from '@/lib/ai/client';
import { buildResumeOptimizationPrompt } from '@/lib/ai/prompts';
import { resumeOptimizationOutputSchema } from '@/lib/ai/schemas';
import { detectFabricatedTokens } from '@/lib/scoring/fabrication-guard';

const generateSchema = z.object({
  resumeVersionId: z.string().uuid(),
  targetJobId: z.string().uuid().optional(),
  language: z.enum(['en', 'id']).default('en')
});

const saveVersionSchema = z.object({
  sourceVersionId: z.string().uuid(),
  targetJobId: z.string().uuid().optional().nullable(),
  optimizedText: z.string().min(40).max(40000)
});

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid resumeVersionId is required.' }, { status: 400 });
  }

  const { data: version, error: verErr } = await supabase
    .from('resume_versions')
    .select('id, resume_id, raw_text, version_number')
    .eq('id', parsed.data.resumeVersionId)
    .eq('user_id', user.id)
    .single();

  if (verErr || !version) {
    return NextResponse.json({ error: 'Resume version not found.' }, { status: 404 });
  }

  let targetJd: string | null = null;
  if (parsed.data.targetJobId) {
    const { data: jd } = await supabase
      .from('job_descriptions')
      .select('raw_description')
      .eq('id', parsed.data.targetJobId)
      .eq('user_id', user.id)
      .maybeSingle();
    targetJd = jd?.raw_description ?? null;
  }

  try {
    const result = await generateStructuredJSON({
      supabase,
      userId: user.id,
      module: 'resume_optimizer',
      prompt: buildResumeOptimizationPrompt(version.raw_text, targetJd, parsed.data.language),
      schema: resumeOptimizationOutputSchema
    });

    // Run deterministic anti-fabrication verification on every suggestion
    const suggestionsWithGuards = result.suggestions.map((s) => ({
      ...s,
      fabricationCheck: detectFabricatedTokens(version.raw_text, s.after)
    }));

    return NextResponse.json({
      sourceVersionId: version.id,
      sourceText: version.raw_text,
      suggestions: suggestionsWithGuards
    });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    const msg = err instanceof Error ? err.message : 'Optimization failed.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = saveVersionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid version payload.' }, { status: 400 });
  }

  const { data: source, error: srcErr } = await supabase
    .from('resume_versions')
    .select('id, resume_id, file_name')
    .eq('id', parsed.data.sourceVersionId)
    .eq('user_id', user.id)
    .single();

  if (srcErr || !source) {
    return NextResponse.json({ error: 'Source resume version not found.' }, { status: 404 });
  }

  const { data: latest } = await supabase
    .from('resume_versions')
    .select('version_number')
    .eq('resume_id', source.resume_id)
    .eq('user_id', user.id)
    .order('version_number', { ascending: false })
    .limit(1)
    .single();

  const nextVersionNumber = (latest?.version_number ?? 1) + 1;

  const { data: newVersion, error: insErr } = await supabase
    .from('resume_versions')
    .insert({
      resume_id: source.resume_id,
      user_id: user.id,
      version_number: nextVersionNumber,
      source_type: 'optimized',
      file_name: source.file_name,
      raw_text: parsed.data.optimizedText,
      parent_version_id: source.id,
      target_job_id: parsed.data.targetJobId ?? null
    })
    .select('*')
    .single();

  if (insErr || !newVersion) {
    return NextResponse.json({ error: insErr?.message ?? 'Failed to save version.' }, { status: 500 });
  }

  await supabase
    .from('resumes')
    .update({ current_version_id: newVersion.id })
    .eq('id', source.resume_id)
    .eq('user_id', user.id);

  return NextResponse.json({ version: newVersion }, { status: 201 });
}

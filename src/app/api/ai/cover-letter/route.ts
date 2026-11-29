import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { AIServiceError, generateStructuredJSON } from '@/lib/ai/client';
import { buildCoverLetterPrompt } from '@/lib/ai/prompts';
import { coverLetterOutputSchema } from '@/lib/ai/schemas';
import { detectFabricatedTokens } from '@/lib/scoring/fabrication-guard';

const generateSchema = z.object({
  resumeVersionId: z.string().uuid(),
  jobDescriptionId: z.string().uuid().optional().nullable(),
  companyName: z.string().min(1).max(140),
  positionTitle: z.string().min(2).max(160),
  jobDescription: z.string().min(20).max(15000),
  templateKey: z.enum(['modern', 'classic', 'concise']).default('modern'),
  tone: z.enum(['professional', 'warm', 'concise', 'executive']).default('professional'),
  language: z.enum(['en', 'id']).default('en'),
  additionalContext: z.string().max(2000).default(''),
  sectionToRegenerate: z.string().optional(),
  existingLetterId: z.string().uuid().optional()
});

const patchSchema = z.object({
  id: z.string().uuid(),
  sections: z.array(
    z.object({
      key: z.enum(['opening', 'body_1', 'body_2', 'closing']),
      label: z.string(),
      content: z.string(),
      evidenceUsed: z.array(z.string()).default([])
    })
  )
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ coverLetters: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error: dbErr } = await supabase
    .from('cover_letters')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(30);

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });
  return NextResponse.json({ coverLetters: data ?? [] });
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
    return NextResponse.json(
      { error: 'Please fill in resume, company, position, and job description.', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { data: version } = await supabase
    .from('resume_versions')
    .select('id, raw_text')
    .eq('id', parsed.data.resumeVersionId)
    .eq('user_id', user.id)
    .single();

  if (!version) {
    return NextResponse.json({ error: 'Selected resume not found.' }, { status: 404 });
  }

  try {
    const generated = await generateStructuredJSON({
      supabase,
      userId: user.id,
      module: 'cover_letter',
      prompt: buildCoverLetterPrompt({
        resumeText: version.raw_text,
        companyName: parsed.data.companyName,
        positionTitle: parsed.data.positionTitle,
        jobDescription: parsed.data.jobDescription,
        tone: parsed.data.tone,
        additionalContext: parsed.data.additionalContext,
        language: parsed.data.language,
        sectionToRegenerate: parsed.data.sectionToRegenerate
      }),
      schema: coverLetterOutputSchema,
      temperature: 0.35
    });

    const fullText = generated.sections.map((s) => s.content).join('\n\n');
    const fabricationCheck = detectFabricatedTokens(version.raw_text, fullText);

    if (parsed.data.existingLetterId) {
      const { data: updated, error: upErr } = await supabase
        .from('cover_letters')
        .update({
          sections: generated.sections,
          full_text: fullText,
          tone: parsed.data.tone,
          template_key: parsed.data.templateKey,
          language: parsed.data.language
        })
        .eq('id', parsed.data.existingLetterId)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (upErr || !updated) {
        return NextResponse.json({ error: upErr?.message ?? 'Update failed' }, { status: 500 });
      }
      return NextResponse.json({ coverLetter: updated, fabricationCheck });
    }

    const { data: created, error: saveErr } = await supabase
      .from('cover_letters')
      .insert({
        user_id: user.id,
        resume_version_id: version.id,
        job_description_id: parsed.data.jobDescriptionId ?? null,
        company_name: parsed.data.companyName,
        position_title: parsed.data.positionTitle,
        template_key: parsed.data.templateKey,
        tone: parsed.data.tone,
        language: parsed.data.language,
        additional_context: parsed.data.additionalContext,
        sections: generated.sections,
        full_text: fullText,
        is_draft: true
      })
      .select('*')
      .single();

    if (saveErr || !created) {
      return NextResponse.json({ error: saveErr?.message ?? 'Save failed' }, { status: 500 });
    }

    return NextResponse.json({ coverLetter: created, fabricationCheck }, { status: 201 });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    const msg = err instanceof Error ? err.message : 'Cover letter generation failed.';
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
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

  const fullText = parsed.data.sections.map((s) => s.content).join('\n\n');
  const { data, error: upErr } = await supabase
    .from('cover_letters')
    .update({ sections: parsed.data.sections, full_text: fullText })
    .eq('id', parsed.data.id)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (upErr || !data) return NextResponse.json({ error: upErr?.message ?? 'Save failed' }, { status: 500 });
  return NextResponse.json({ coverLetter: data });
}

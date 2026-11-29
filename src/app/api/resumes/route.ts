import { NextResponse, after, type NextRequest } from 'next/server';
import { isGeminiConfigured, isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { DocumentValidationError, extractResumeText } from '@/lib/documents/parser';
import { sanitizeFilename } from '@/lib/utils';
import { dispatchAutomationEvent } from '@/services/automation.service';
import { analyzeResumeVersion } from '@/services/resume.service';
import type { AppLanguage } from '@/types/database';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ resumes: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: resumes, error: dbErr } = await supabase
    .from('resumes')
    .select(
      `
      *,
      versions:resume_versions!resume_versions_resume_id_fkey (
        id, version_number, source_type, file_name, file_mime, file_size_bytes, created_at
      )
    `
    )
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false });

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

  const { data: analyses } = await supabase
    .from('resume_analyses')
    .select('id, resume_version_id, overall_score, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return NextResponse.json({ resumes: resumes ?? [], analyses: analyses ?? [] });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get('file');
  const titleInput = String(formData.get('title') ?? '').trim();
  const language: AppLanguage = formData.get('language') === 'id' ? 'id' : 'en';

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Resume file is required.' }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const extracted = await extractResumeText(buffer, file.name, file.type);

    const safeFileName = sanitizeFilename(file.name);
    const storagePath = `${user.id}/${Date.now()}_${safeFileName}`;
    const mimeType =
      extracted.fileType === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    const { error: uploadErr } = await supabase.storage
      .from('resumes')
      .upload(storagePath, buffer, { contentType: mimeType, upsert: false });

    if (uploadErr) {
      return NextResponse.json({ error: `Storage upload failed: ${uploadErr.message}` }, { status: 500 });
    }

    // Check whether user has any existing primary resume
    const { count: existingCount } = await supabase
      .from('resumes')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);

    const derivedTitle =
      titleInput || file.name.replace(/\.(pdf|docx)$/i, '').replace(/[_-]+/g, ' ').trim();

    const { data: resume, error: resErr } = await supabase
      .from('resumes')
      .insert({
        user_id: user.id,
        title: derivedTitle.slice(0, 140),
        is_primary: (existingCount ?? 0) === 0
      })
      .select('*')
      .single();

    if (resErr || !resume) {
      await supabase.storage.from('resumes').remove([storagePath]);
      return NextResponse.json({ error: resErr?.message ?? 'Failed to create resume record.' }, { status: 500 });
    }

    const { data: version, error: verErr } = await supabase
      .from('resume_versions')
      .insert({
        resume_id: resume.id,
        user_id: user.id,
        version_number: 1,
        source_type: 'upload',
        file_path: storagePath,
        file_name: safeFileName,
        file_mime: mimeType,
        file_size_bytes: buffer.length,
        raw_text: extracted.text
      })
      .select('*')
      .single();

    if (verErr || !version) {
      await supabase.from('resumes').delete().eq('id', resume.id);
      await supabase.storage.from('resumes').remove([storagePath]);
      return NextResponse.json({ error: verErr?.message ?? 'Failed to save resume version.' }, { status: 500 });
    }

    await supabase
      .from('resumes')
      .update({ current_version_id: version.id })
      .eq('id', resume.id)
      .eq('user_id', user.id);

    // Non-blocking smart automation: auto-analyze uploaded resume if rule enabled & Gemini ready
    if (isGeminiConfigured()) {
      after(async () => {
        await dispatchAutomationEvent({
          supabase,
          userId: user.id,
          triggerEvent: 'resume.uploaded',
          actionType: 'run_resume_analysis',
          entityId: version.id,
          language,
          payload: { resumeId: resume.id, versionId: version.id },
          executor: async () => {
            await analyzeResumeVersion({
              supabase,
              userId: user.id,
              resumeVersionId: version.id,
              language
            });
          }
        });
      });
    }

    return NextResponse.json(
      {
        resume: { ...resume, current_version_id: version.id },
        version,
        extractedCharacters: extracted.characterCount
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DocumentValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Upload processing failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

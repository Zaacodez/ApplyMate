import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';

const patchSchema = z.object({
  title: z.string().min(1).max(140).optional(),
  is_primary: z.boolean().optional()
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const { data: resume, error: dbErr } = await supabase
    .from('resumes')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (dbErr || !resume) return NextResponse.json({ error: 'Resume not found.' }, { status: 404 });

  const { data: versions } = await supabase
    .from('resume_versions')
    .select('*')
    .eq('resume_id', id)
    .eq('user_id', user.id)
    .order('version_number', { ascending: false });

  return NextResponse.json({ resume, versions: versions ?? [] });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  if (parsed.data.is_primary) {
    await supabase
      .from('resumes')
      .update({ is_primary: false })
      .eq('user_id', user.id);
  }

  const { data, error: upErr } = await supabase
    .from('resumes')
    .update(parsed.data)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (upErr || !data) {
    return NextResponse.json({ error: upErr?.message ?? 'Update failed' }, { status: 500 });
  }

  return NextResponse.json({ resume: data });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;

  // Gather storage paths before DB cascade deletion
  const { data: versions } = await supabase
    .from('resume_versions')
    .select('file_path')
    .eq('resume_id', id)
    .eq('user_id', user.id);

  const paths = (versions ?? [])
    .map((v) => v.file_path)
    .filter((p): p is string => Boolean(p));

  const { error: delErr } = await supabase
    .from('resumes')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  if (paths.length > 0) {
    await supabase.storage.from('resumes').remove(paths);
  }

  return NextResponse.json({ ok: true, deletedFiles: paths.length });
}

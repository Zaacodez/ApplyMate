import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [
    { data: profile },
    { data: preferences },
    { data: resumes },
    { data: applications },
    { data: coverLetters },
    { data: interviews },
    { data: careerInsights }
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('resumes').select('*').eq('user_id', user.id),
    supabase.from('job_applications').select('*').eq('user_id', user.id),
    supabase.from('cover_letters').select('*').eq('user_id', user.id),
    supabase.from('interview_sessions').select('*').eq('user_id', user.id),
    supabase.from('career_insights').select('*').eq('user_id', user.id)
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    email: user.email,
    profile,
    preferences,
    resumes: resumes ?? [],
    jobApplications: applications ?? [],
    coverLetters: coverLetters ?? [],
    interviewSessions: interviews ?? [],
    careerInsights: careerInsights ?? []
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="applymate-data-export.json"',
      'Cache-Control': 'no-store'
    }
  });
}

export async function DELETE() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: versions } = await supabase
    .from('resume_versions')
    .select('file_path')
    .eq('user_id', user.id);

  const filePaths = (versions ?? [])
    .map((v) => v.file_path)
    .filter((p): p is string => Boolean(p));

  const { error: delErr } = await supabase.from('resumes').delete().eq('user_id', user.id);
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

  if (filePaths.length > 0) {
    await supabase.storage.from('resumes').remove(filePaths);
  }

  return NextResponse.json({ ok: true, removedStorageObjects: filePaths.length });
}

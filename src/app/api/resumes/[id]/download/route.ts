import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const versionId = request.nextUrl.searchParams.get('versionId');

  const query = versionId
    ? supabase
        .from('resume_versions')
        .select('file_path, file_name')
        .eq('id', versionId)
        .eq('resume_id', id)
        .eq('user_id', user.id)
        .single()
    : supabase
        .from('resume_versions')
        .select('file_path, file_name')
        .eq('resume_id', id)
        .eq('user_id', user.id)
        .order('version_number', { ascending: false })
        .limit(1)
        .single();

  const { data: version, error: verErr } = await query;
  if (verErr || !version?.file_path) {
    return NextResponse.json({ error: 'No stored file found for this resume.' }, { status: 404 });
  }

  // Short-lived 60-second signed download URL
  const { data: signed, error: signErr } = await supabase.storage
    .from('resumes')
    .createSignedUrl(version.file_path, 60, { download: version.file_name || 'resume.pdf' });

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json({ error: 'Failed to generate signed URL.' }, { status: 500 });
  }

  return NextResponse.json({ url: signed.signedUrl, expiresInSeconds: 60 });
}

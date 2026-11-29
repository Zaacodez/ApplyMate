import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { AIServiceError } from '@/lib/ai/client';
import { analyzeResumeVersion } from '@/services/resume.service';

const requestSchema = z.object({
  resumeVersionId: z.string().uuid(),
  language: z.enum(['en', 'id']).default('en')
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ analyses: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error: dbErr } = await supabase
    .from('resume_analyses')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(25);

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });
  return NextResponse.json({ analyses: data ?? [] });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Valid resumeVersionId is required.', details: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const analysis = await analyzeResumeVersion({
      supabase,
      userId: user.id,
      resumeVersionId: parsed.data.resumeVersionId,
      language: parsed.data.language
    });
    return NextResponse.json({ analysis }, { status: 201 });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    const msg = err instanceof Error ? err.message : 'Resume analysis failed.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

import { NextResponse, after, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { dispatchAutomationEvent } from '@/services/automation.service';

const createJobSchema = z.object({
  company_name: z.string().max(140).default(''),
  position_title: z.string().min(2).max(160),
  location: z.string().max(120).default(''),
  job_url: z.string().max(500).default(''),
  raw_description: z.string().min(40).max(15000),
  language: z.enum(['en', 'id']).default('en')
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ jobs: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error: dbErr } = await supabase
    .from('job_descriptions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(40);

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });
  return NextResponse.json({ jobs: data ?? [] });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please provide a position title and job description (min 40 characters).', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { data: job, error: dbErr } = await supabase
    .from('job_descriptions')
    .insert({
      user_id: user.id,
      ...parsed.data
    })
    .select('*')
    .single();

  if (dbErr || !job) {
    return NextResponse.json({ error: dbErr?.message ?? 'Failed to save job description.' }, { status: 500 });
  }

  after(async () => {
    await dispatchAutomationEvent({
      supabase,
      userId: user.id,
      triggerEvent: 'job_description.saved',
      actionType: 'offer_job_match',
      entityId: job.id,
      language: parsed.data.language
    });
  });

  return NextResponse.json({ job }, { status: 201 });
}

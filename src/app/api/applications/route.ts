import { NextResponse, after, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { dispatchAutomationEvent } from '@/services/automation.service';

const statusEnum = z.enum([
  'wishlist',
  'applied',
  'assessment',
  'interview',
  'offer',
  'rejected',
  'withdrawn'
]);

const createAppSchema = z.object({
  company_name: z.string().min(1).max(140),
  position_title: z.string().min(2).max(160),
  location: z.string().max(120).default(''),
  job_url: z.string().max(500).default(''),
  job_description_text: z.string().max(15000).default(''),
  resume_version_id: z.string().uuid().optional().nullable(),
  status: statusEnum.default('wishlist'),
  applied_at: z.string().optional().nullable(),
  salary_min: z.number().int().min(0).optional().nullable(),
  salary_max: z.number().int().min(0).optional().nullable(),
  salary_currency: z.string().max(10).default('IDR'),
  next_interview_at: z.string().optional().nullable(),
  follow_up_at: z.string().optional().nullable(),
  notes: z.string().max(5000).default(''),
  language: z.enum(['en', 'id']).default('en')
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ applications: [], history: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: applications, error: appErr }, { data: history }] = await Promise.all([
    supabase
      .from('job_applications')
      .select('*')
      .eq('user_id', user.id)
      .order('position_order', { ascending: true })
      .order('updated_at', { ascending: false }),
    supabase
      .from('application_status_history')
      .select('*')
      .eq('user_id', user.id)
      .order('changed_at', { ascending: false })
      .limit(200)
  ]);

  if (appErr) return NextResponse.json({ error: appErr.message }, { status: 500 });
  return NextResponse.json({ applications: applications ?? [], history: history ?? [] });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createAppSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Company and position title are required.', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { language, ...fields } = parsed.data;

  const { data: app, error: insErr } = await supabase
    .from('job_applications')
    .insert({
      user_id: user.id,
      ...fields,
      applied_at:
        fields.applied_at ||
        (fields.status === 'applied' ? new Date().toISOString().slice(0, 10) : null)
    })
    .select('*')
    .single();

  if (insErr || !app) {
    return NextResponse.json({ error: insErr?.message ?? 'Failed to create application.' }, { status: 500 });
  }

  // Record initial status history immediately
  await supabase.from('application_status_history').insert({
    application_id: app.id,
    user_id: user.id,
    from_status: null,
    to_status: app.status,
    note: 'Application created'
  });

  after(async () => {
    await dispatchAutomationEvent({
      supabase,
      userId: user.id,
      triggerEvent: 'application.created',
      actionType: 'init_application_history',
      entityId: app.id,
      language
    });

    if (app.next_interview_at) {
      await dispatchAutomationEvent({
        supabase,
        userId: user.id,
        triggerEvent: 'interview.scheduled',
        actionType: 'create_interview_reminder',
        entityId: app.id,
        language,
        payload: { nextInterviewAt: app.next_interview_at }
      });
    }
  });

  return NextResponse.json({ application: app }, { status: 201 });
}

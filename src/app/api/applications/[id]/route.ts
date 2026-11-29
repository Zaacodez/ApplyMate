import { NextResponse, after, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { dispatchAutomationEvent } from '@/services/automation.service';

const patchSchema = z.object({
  company_name: z.string().min(1).max(140).optional(),
  position_title: z.string().min(2).max(160).optional(),
  location: z.string().max(120).optional(),
  job_url: z.string().max(500).optional(),
  job_description_text: z.string().max(15000).optional(),
  resume_version_id: z.string().uuid().optional().nullable(),
  status: z
    .enum(['wishlist', 'applied', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn'])
    .optional(),
  position_order: z.number().int().min(0).optional(),
  salary_min: z.number().int().min(0).optional().nullable(),
  salary_max: z.number().int().min(0).optional().nullable(),
  salary_currency: z.string().max(10).optional(),
  next_interview_at: z.string().optional().nullable(),
  follow_up_at: z.string().optional().nullable(),
  notes: z.string().max(5000).optional(),
  status_note: z.string().max(400).optional(),
  language: z.enum(['en', 'id']).default('en')
});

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
    return NextResponse.json({ error: 'Invalid update payload.' }, { status: 400 });
  }

  const { status, status_note, language, ...otherFields } = parsed.data;

  let updatedApp = null;

  if (status) {
    const { data: rpcApp, error: rpcErr } = await supabase.rpc('transition_application_status', {
      p_application_id: id,
      p_to_status: status,
      p_note: status_note ?? '',
      p_position_order: otherFields.position_order ?? null
    });

    if (rpcErr) {
      return NextResponse.json({ error: rpcErr.message }, { status: 500 });
    }
    updatedApp = rpcApp;
  }

  if (Object.keys(otherFields).length > 0) {
    const { data: patched, error: upErr } = await supabase
      .from('job_applications')
      .update(otherFields)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (upErr || !patched) {
      return NextResponse.json({ error: upErr?.message ?? 'Update failed.' }, { status: 500 });
    }
    updatedApp = patched;
  }

  if (!updatedApp) {
    return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
  }

  after(async () => {
    if (status === 'rejected') {
      await dispatchAutomationEvent({
        supabase,
        userId: user.id,
        triggerEvent: 'application.rejected',
        actionType: 'offer_rejection_review',
        entityId: id,
        language
      });
    }
    if (status === 'interview' || otherFields.next_interview_at) {
      await dispatchAutomationEvent({
        supabase,
        userId: user.id,
        triggerEvent: 'interview.scheduled',
        actionType: 'create_interview_reminder',
        entityId: id,
        language,
        payload: { nextInterviewAt: otherFields.next_interview_at ?? null }
      });
    }
  });

  return NextResponse.json({ application: updatedApp });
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
  const { error: delErr } = await supabase
    .from('job_applications')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

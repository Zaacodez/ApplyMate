import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { dispatchAutomationEvent } from '@/services/automation.service';

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Supabase admin credentials not configured.' }, { status: 503 });
  }

  const supabase = createSupabaseAdminClient();
  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const { data: dueInterviews, error } = await supabase
    .from('job_applications')
    .select('id, user_id, company_name, position_title, next_interview_at')
    .gte('next_interview_at', now.toISOString())
    .lte('next_interview_at', in24Hours)
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let processed = 0;
  for (const app of dueInterviews ?? []) {
    const res = await dispatchAutomationEvent({
      supabase,
      userId: app.user_id,
      triggerEvent: 'interview.scheduled',
      actionType: 'create_interview_reminder',
      entityId: app.id,
      payload: {
        company: app.company_name,
        position: app.position_title,
        nextInterviewAt: app.next_interview_at
      }
    });
    if (res.executed) processed++;
  }

  return NextResponse.json({ checked: dueInterviews?.length ?? 0, dispatched: processed });
}

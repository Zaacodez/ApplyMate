import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { dispatchAutomationEvent } from '@/services/automation.service';
import { analyzeResumeVersion } from '@/services/resume.service';
import type { AutomationActionType, AutomationTriggerEvent } from '@/types/database';

const toggleSchema = z.object({
  ruleId: z.string().uuid(),
  is_enabled: z.boolean()
});

const retrySchema = z.object({
  executionId: z.string().uuid()
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ rules: [], executions: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: rules }, { data: executions }] = await Promise.all([
    supabase
      .from('automation_rules')
      .select('*')
      .eq('user_id', user.id)
      .order('trigger_event', { ascending: true }),
    supabase
      .from('automation_executions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30)
  ]);

  return NextResponse.json({ rules: rules ?? [], executions: executions ?? [] });
}

export async function PATCH(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

  const { data, error: upErr } = await supabase
    .from('automation_rules')
    .update({ is_enabled: parsed.data.is_enabled })
    .eq('id', parsed.data.ruleId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (upErr || !data) return NextResponse.json({ error: upErr?.message ?? 'Update failed' }, { status: 500 });
  return NextResponse.json({ rule: data });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = retrySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Valid executionId required.' }, { status: 400 });

  const { data: exec } = await supabase
    .from('automation_executions')
    .select('*')
    .eq('id', parsed.data.executionId)
    .eq('user_id', user.id)
    .single();

  if (!exec) return NextResponse.json({ error: 'Execution not found.' }, { status: 404 });
  if (exec.retry_count >= 5) {
    return NextResponse.json({ error: 'Maximum retry limit reached.' }, { status: 400 });
  }

  const result = await dispatchAutomationEvent({
    supabase,
    userId: user.id,
    triggerEvent: exec.trigger_event as AutomationTriggerEvent,
    actionType: exec.action_type as AutomationActionType,
    entityId: exec.entity_id ?? exec.id,
    executor:
      exec.action_type === 'run_resume_analysis' && exec.entity_id
        ? async () => {
            await analyzeResumeVersion({
              supabase,
              userId: user.id,
              resumeVersionId: exec.entity_id,
              language: 'en'
            });
          }
        : undefined
  });

  return NextResponse.json({ result });
}

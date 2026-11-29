import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AutomationActionType,
  AutomationTriggerEvent,
  AppLanguage
} from '@/types/database';

export interface AutomationEventInput {
  supabase: SupabaseClient;
  userId: string;
  triggerEvent: AutomationTriggerEvent;
  actionType: AutomationActionType;
  entityId: string;
  language?: AppLanguage;
  payload?: Record<string, unknown>;
  executor?: () => Promise<void>;
}

const DEFAULT_NOTIFICATIONS: Record<
  AutomationActionType,
  { en: { title: string; body: string; url: string }; id: { title: string; body: string; url: string } }
> = {
  run_resume_analysis: {
    en: {
      title: 'Resume analysis completed',
      body: 'Your uploaded resume has been analyzed. Review strengths, weak bullets, and score details.',
      url: '/analyzer'
    },
    id: {
      title: 'Analisis CV selesai',
      body: 'CV yang Anda unggah telah dianalisis. Tinjau kekuatan, poin lemah, dan rekomendasi.',
      url: '/analyzer'
    }
  },
  offer_job_match: {
    en: {
      title: 'Job description saved — ready to match',
      body: 'Compare this saved job description against your primary resume for a deterministic match score.',
      url: '/matcher'
    },
    id: {
      title: 'Deskripsi lowongan tersimpan — siap dicocokkan',
      body: 'Bandingkan lowongan ini dengan CV utama Anda untuk melihat skor kecocokan deterministik.',
      url: '/matcher'
    }
  },
  init_application_history: {
    en: {
      title: 'Application tracking initialized',
      body: 'Initial status history has been recorded for your new job application.',
      url: '/applications'
    },
    id: {
      title: 'Pelacakan lamaran dimulai',
      body: 'Riwayat status awal telah dicatat untuk lamaran kerja baru Anda.',
      url: '/applications'
    }
  },
  create_interview_reminder: {
    en: {
      title: 'Interview scheduled — reminder created',
      body: 'Your upcoming interview has been scheduled. Practice targeted questions in Interview Coach.',
      url: '/interview'
    },
    id: {
      title: 'Wawancara terjadwal — pengingat dibuat',
      body: 'Jadwal wawancara Anda telah dicatat. Latih pertanyaan terkait di Pelatih Wawancara.',
      url: '/interview'
    }
  },
  offer_interview_report: {
    en: {
      title: 'Interview completed — evaluation report ready',
      body: 'Review your 6-axis score breakdown, suggested stronger answers, and recommended study topics.',
      url: '/interview'
    },
    id: {
      title: 'Wawancara selesai — laporan evaluasi siap',
      body: 'Tinjau skor 6 kriteria, saran jawaban lebih kuat, dan topik belajar rekomendasi.',
      url: '/interview'
    }
  },
  offer_rejection_review: {
    en: {
      title: 'Application closed — review opportunity',
      body: 'Analyze skill gaps from this rejected application to strengthen your next submission.',
      url: '/career'
    },
    id: {
      title: 'Lamaran ditolak — tinjau peluang perbaikan',
      body: 'Analisis kesenjangan keahlian dari lamaran ini untuk memperkuat lamaran berikutnya.',
      url: '/career'
    }
  }
};

export function buildIdempotencyKey(
  triggerEvent: AutomationTriggerEvent,
  actionType: AutomationActionType,
  entityId: string
): string {
  return `${triggerEvent}:${actionType}:${entityId}`;
}

/**
 * Reliable DB-tracked automation dispatcher with rule check, idempotency,
 * execution logging, and notification creation.
 */
export async function dispatchAutomationEvent(input: AutomationEventInput): Promise<{
  executed: boolean;
  executionId?: string;
  skippedReason?: string;
}> {
  const {
    supabase,
    userId,
    triggerEvent,
    actionType,
    entityId,
    language = 'en',
    payload = {},
    executor
  } = input;

  // 1. Check user rule state
  const { data: rule } = await supabase
    .from('automation_rules')
    .select('id, is_enabled')
    .eq('user_id', userId)
    .eq('trigger_event', triggerEvent)
    .eq('action_type', actionType)
    .maybeSingle();

  if (rule && !rule.is_enabled) {
    return { executed: false, skippedReason: 'rule_disabled' };
  }

  const idempotencyKey = buildIdempotencyKey(triggerEvent, actionType, entityId);

  // 2. Idempotency guard
  const { data: existing } = await supabase
    .from('automation_executions')
    .select('id, status')
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle();

  if (existing && (existing.status === 'succeeded' || existing.status === 'running')) {
    return { executed: false, executionId: existing.id, skippedReason: 'already_executed' };
  }

  const now = new Date().toISOString();
  const { data: execRow, error: insertErr } = await supabase
    .from('automation_executions')
    .upsert(
      {
        user_id: userId,
        rule_id: rule?.id ?? null,
        trigger_event: triggerEvent,
        action_type: actionType,
        entity_id: entityId,
        idempotency_key: idempotencyKey,
        status: 'running',
        payload,
        started_at: now,
        error_message: null
      },
      { onConflict: 'idempotency_key' }
    )
    .select('id, retry_count')
    .single();

  if (insertErr || !execRow) {
    return { executed: false, skippedReason: 'insert_failed' };
  }

  try {
    if (executor) {
      await executor();
    }

    const template = DEFAULT_NOTIFICATIONS[actionType][language];
    await supabase.from('notifications').insert({
      user_id: userId,
      type: actionType === 'create_interview_reminder' ? 'reminder' : 'automation',
      title: template.title,
      body: template.body,
      action_url: `/${language}${template.url}`
    });

    await supabase
      .from('automation_executions')
      .update({
        status: 'succeeded',
        completed_at: new Date().toISOString()
      })
      .eq('id', execRow.id);

    return { executed: true, executionId: execRow.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Automation execution failed';
    await supabase
      .from('automation_executions')
      .update({
        status: 'failed',
        retry_count: Math.min(5, (execRow.retry_count ?? 0) + 1),
        error_message: message.slice(0, 500),
        completed_at: new Date().toISOString()
      })
      .eq('id', execRow.id);

    return { executed: false, executionId: execRow.id, skippedReason: 'failed' };
  }
}

import { setRequestLocale } from 'next-intl/server';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  DEMO_INTERVIEW_ANSWERS,
  DEMO_INTERVIEW_QUESTIONS,
  DEMO_INTERVIEW_REPORT,
  DEMO_INTERVIEW_SESSION,
  DEMO_INTERVIEW_SESSIONS,
  DEMO_VERSION_OPTIONS
} from '@/lib/demo-data';
import { InterviewWorkspace, type SessionSummary } from '@/features/interview/interview-workspace';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

export default async function InterviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const demo = isDemoPreviewEnabled();
  const versions: VersionOption[] = demo ? [...DEMO_VERSION_OPTIONS] : [];
  let sessions: SessionSummary[] = demo ? DEMO_INTERVIEW_SESSIONS : [];

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: resumeRows }, { data: sessionRows }] = await Promise.all([
        supabase
          .from('resumes')
          .select(
            `id, title, versions:resume_versions!resume_versions_resume_id_fkey (id, version_number, source_type)`
          )
          .eq('user_id', user.id),
        supabase
          .from('interview_sessions')
          .select('*, interview_reports(overall_score)')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(20)
      ]);

      for (const r of resumeRows ?? []) {
        const vers = (r.versions as Array<{ id: string; version_number: number; source_type: string }>) ?? [];
        for (const v of vers) {
          versions.push({
            id: v.id,
            label: `${r.title} (v${v.version_number} · ${v.source_type})`
          });
        }
      }
      sessions = (sessionRows as unknown as SessionSummary[] | null) ?? [];
    }
  }

  return (
    <InterviewWorkspace
      versions={versions}
      initialSessions={sessions}
      initialActiveSession={demo ? DEMO_INTERVIEW_SESSION : null}
      initialQuestions={demo ? DEMO_INTERVIEW_QUESTIONS : []}
      initialAnswers={demo ? DEMO_INTERVIEW_ANSWERS : []}
      initialReport={demo ? DEMO_INTERVIEW_REPORT : null}
    />
  );
}

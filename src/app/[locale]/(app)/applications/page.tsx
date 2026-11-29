import { setRequestLocale } from 'next-intl/server';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  DEMO_APPLICATIONS,
  DEMO_STATUS_HISTORY,
  DEMO_VERSION_OPTIONS
} from '@/lib/demo-data';
import { ApplicationsWorkspace } from '@/features/applications/applications-workspace';
import type { ApplicationStatusHistoryRow, JobApplicationRow } from '@/types/database';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

export default async function ApplicationsPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const demo = isDemoPreviewEnabled();
  let apps: JobApplicationRow[] = demo ? DEMO_APPLICATIONS : [];
  let history: ApplicationStatusHistoryRow[] = demo ? DEMO_STATUS_HISTORY : [];
  const versions: VersionOption[] = demo ? [...DEMO_VERSION_OPTIONS] : [];

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: appRows }, { data: histRows }, { data: resumeRows }] = await Promise.all([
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
          .limit(200),
        supabase
          .from('resumes')
          .select(
            `id, title, versions:resume_versions!resume_versions_resume_id_fkey (id, version_number, source_type)`
          )
          .eq('user_id', user.id)
      ]);

      apps = (appRows as JobApplicationRow[] | null) ?? [];
      history = (histRows as ApplicationStatusHistoryRow[] | null) ?? [];
      for (const r of resumeRows ?? []) {
        const vers = (r.versions as Array<{ id: string; version_number: number; source_type: string }>) ?? [];
        for (const v of vers) {
          versions.push({
            id: v.id,
            label: `${r.title} (v${v.version_number})`
          });
        }
      }
    }
  }

  return (
    <ApplicationsWorkspace
      initialApps={apps}
      initialHistory={history}
      versions={versions}
    />
  );
}

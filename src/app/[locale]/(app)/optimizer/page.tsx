import { setRequestLocale } from 'next-intl/server';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  DEMO_JOB_OPTIONS,
  DEMO_OPTIMIZER_SOURCE,
  DEMO_OPTIMIZER_SUGGESTIONS,
  DEMO_VERSION_OPTIONS
} from '@/lib/demo-data';
import { OptimizerWorkspace } from '@/features/optimizer/optimizer-workspace';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

export default async function OptimizerPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ versionId?: string; jobId?: string }>;
}) {
  const { locale } = await params;
  const { versionId, jobId } = await searchParams;
  setRequestLocale(locale);

  const demo = isDemoPreviewEnabled();
  const versions: VersionOption[] = demo ? [...DEMO_VERSION_OPTIONS] : [];
  const jobs: Array<{ id: string; label: string }> = demo ? [...DEMO_JOB_OPTIONS] : [];

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: resumeRows }, { data: jobRows }] = await Promise.all([
        supabase
          .from('resumes')
          .select(
            `id, title, versions:resume_versions!resume_versions_resume_id_fkey (id, version_number, source_type)`
          )
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false }),
        supabase
          .from('job_descriptions')
          .select('id, company_name, position_title')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(30)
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
      for (const j of jobRows ?? []) {
        jobs.push({
          id: j.id,
          label: j.company_name ? `${j.company_name} — ${j.position_title}` : j.position_title
        });
      }
    }
  }

  return (
    <OptimizerWorkspace
      versions={versions}
      jobs={jobs}
      defaultVersionId={versionId}
      defaultJobId={jobId}
      initialSourceText={demo ? DEMO_OPTIMIZER_SOURCE : ''}
      initialSuggestions={demo ? DEMO_OPTIMIZER_SUGGESTIONS : []}
    />
  );
}

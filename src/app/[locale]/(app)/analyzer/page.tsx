import { setRequestLocale } from 'next-intl/server';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEMO_ANALYSES, DEMO_VERSION_OPTIONS } from '@/lib/demo-data';
import { AnalyzerWorkspace, type VersionOption } from '@/features/analyzer/analyzer-workspace';
import type { ResumeAnalysisRow } from '@/types/database';

export default async function AnalyzerPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ versionId?: string }>;
}) {
  const { locale } = await params;
  const { versionId } = await searchParams;
  setRequestLocale(locale);

  const demo = isDemoPreviewEnabled();
  const versions: VersionOption[] = demo ? [...DEMO_VERSION_OPTIONS] : [];
  let analyses: ResumeAnalysisRow[] = demo ? DEMO_ANALYSES : [];

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: resumeRows }, { data: analysisRows }] = await Promise.all([
        supabase
          .from('resumes')
          .select(
            `
            id, title,
            versions:resume_versions!resume_versions_resume_id_fkey (
              id, version_number, source_type
            )
          `
          )
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false }),
        supabase
          .from('resume_analyses')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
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
      analyses = (analysisRows as ResumeAnalysisRow[] | null) ?? [];
    }
  }

  return (
    <AnalyzerWorkspace
      versions={versions}
      initialAnalyses={analyses}
      defaultVersionId={versionId}
    />
  );
}

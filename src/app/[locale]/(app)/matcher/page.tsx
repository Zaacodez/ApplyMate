import { setRequestLocale } from 'next-intl/server';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEMO_MATCHES, DEMO_VERSION_OPTIONS } from '@/lib/demo-data';
import { MatcherWorkspace, type JobMatchWithMeta } from '@/features/matcher/matcher-workspace';
import { DEFAULT_MATCH_WEIGHTS, type MatchWeights } from '@/types/database';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

export default async function MatcherPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const demo = isDemoPreviewEnabled();
  const versions: VersionOption[] = demo ? [...DEMO_VERSION_OPTIONS] : [];
  let matches: JobMatchWithMeta[] = demo ? DEMO_MATCHES : [];
  let defaultWeights: MatchWeights = DEFAULT_MATCH_WEIGHTS;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: resumeRows }, { data: matchRows }, { data: prefs }] = await Promise.all([
        supabase
          .from('resumes')
          .select(
            `id, title, versions:resume_versions!resume_versions_resume_id_fkey (id, version_number, source_type)`
          )
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false }),
        supabase
          .from('job_matches')
          .select('*, job_descriptions(company_name, position_title)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('user_preferences')
          .select('default_match_weights')
          .eq('user_id', user.id)
          .maybeSingle()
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
      matches = (matchRows as unknown as JobMatchWithMeta[] | null) ?? [];
      if (prefs?.default_match_weights) {
        defaultWeights = prefs.default_match_weights as MatchWeights;
      }
    }
  }

  return (
    <MatcherWorkspace
      versions={versions}
      initialMatches={matches}
      defaultWeights={defaultWeights}
    />
  );
}

import { setRequestLocale } from 'next-intl/server';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEMO_RESUMES } from '@/lib/demo-data';
import { ResumesWorkspace, type ResumeListItem } from '@/features/resumes/resumes-workspace';

export default async function ResumesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  let items: ResumeListItem[] = isDemoPreviewEnabled() ? DEMO_RESUMES : [];

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: resumes }, { data: analyses }] = await Promise.all([
        supabase
          .from('resumes')
          .select(
            `
            *,
            versions:resume_versions!resume_versions_resume_id_fkey (
              id, version_number, source_type, file_name, file_size_bytes, created_at
            )
          `
          )
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false }),
        supabase
          .from('resume_analyses')
          .select('resume_version_id, overall_score')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
      ]);

      const scoreMap = new Map<string, number>();
      for (const a of analyses ?? []) {
        if (!scoreMap.has(a.resume_version_id)) {
          scoreMap.set(a.resume_version_id, a.overall_score);
        }
      }

      items = ((resumes as unknown as ResumeListItem[] | null) ?? []).map((r) => ({
        ...r,
        latestScore: r.current_version_id ? (scoreMap.get(r.current_version_id) ?? null) : null
      }));
    }
  }

  return <ResumesWorkspace initialResumes={items} />;
}

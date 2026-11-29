import { setRequestLocale } from 'next-intl/server';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEMO_CAREER_INSIGHT, DEMO_PROFILE, DEMO_ROADMAP } from '@/lib/demo-data';
import { CareerWorkspace } from '@/features/career/career-workspace';
import type { CareerInsightRow, LearningRoadmapRow } from '@/types/database';

export default async function CareerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const demo = isDemoPreviewEnabled();
  let insight: CareerInsightRow | null = demo ? DEMO_CAREER_INSIGHT : null;
  let roadmap: LearningRoadmapRow | null = demo ? DEMO_ROADMAP : null;
  let defaultTargetRole = demo ? DEMO_PROFILE.target_role : '';

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: profile }, { data: insights }, { data: roadmaps }] = await Promise.all([
        supabase.from('profiles').select('target_role').eq('id', user.id).maybeSingle(),
        supabase
          .from('career_insights')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1),
        supabase
          .from('learning_roadmaps')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
          .limit(1)
      ]);
      defaultTargetRole = profile?.target_role ?? '';
      insight = (insights?.[0] as CareerInsightRow | undefined) ?? null;
      roadmap = (roadmaps?.[0] as LearningRoadmapRow | undefined) ?? null;
    }
  }

  return (
    <CareerWorkspace
      initialInsight={insight}
      initialRoadmap={roadmap}
      defaultTargetRole={defaultTargetRole}
    />
  );
}

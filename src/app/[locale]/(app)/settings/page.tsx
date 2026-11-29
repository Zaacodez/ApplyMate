import { setRequestLocale } from 'next-intl/server';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  DEMO_AUTOMATION_EXECUTIONS,
  DEMO_AUTOMATION_RULES,
  DEMO_PROFILE
} from '@/lib/demo-data';
import { SettingsWorkspace } from '@/features/settings/settings-workspace';
import type {
  AutomationExecutionRow,
  AutomationRuleRow,
  ProfileRow
} from '@/types/database';

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const demo = isDemoPreviewEnabled();
  let profile: ProfileRow | null = demo ? DEMO_PROFILE : null;
  let rules: AutomationRuleRow[] = demo ? DEMO_AUTOMATION_RULES : [];
  let executions: AutomationExecutionRow[] = demo ? DEMO_AUTOMATION_EXECUTIONS : [];
  let avatarUrl: string | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: p }, { data: r }, { data: ex }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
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
      profile = (p as ProfileRow | null) ?? null;
      rules = (r as AutomationRuleRow[] | null) ?? [];
      executions = (ex as AutomationExecutionRow[] | null) ?? [];

      if (profile?.avatar_path) {
        const { data: signed } = await supabase.storage
          .from('avatars')
          .createSignedUrl(profile.avatar_path, 300);
        avatarUrl = signed?.signedUrl ?? null;
      }
    }
  }

  return (
    <SettingsWorkspace
      initialProfile={profile}
      initialRules={rules}
      initialExecutions={executions}
      avatarUrl={avatarUrl}
    />
  );
}

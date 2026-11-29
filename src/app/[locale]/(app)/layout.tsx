import { setRequestLocale } from 'next-intl/server';
import { AppShell } from '@/components/layout/app-shell';
import {
  isDemoPreviewEnabled,
  isGeminiConfigured,
  isSupabaseConfigured
} from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEMO_NOTIFICATIONS, DEMO_PROFILE } from '@/lib/demo-data';
import type { NotificationRow } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AuthenticatedAppLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabaseReady = isSupabaseConfigured();
  const geminiReady = isGeminiConfigured();
  const demoPreview = isDemoPreviewEnabled();

  let userName = demoPreview ? DEMO_PROFILE.full_name : '';
  let userRole = demoPreview ? DEMO_PROFILE.target_role : '';
  let userEmail = demoPreview ? 'nadia@applymate.demo' : '';
  let notifications: NotificationRow[] = demoPreview ? DEMO_NOTIFICATIONS : [];

  if (supabaseReady) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      userEmail = user.email ?? '';
      const [{ data: profile }, { data: notifs }] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, target_role')
          .eq('id', user.id)
          .maybeSingle(),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(15)
      ]);
      userName = profile?.full_name ?? user.email?.split('@')[0] ?? '';
      userRole = profile?.target_role ?? '';
      notifications = (notifs as NotificationRow[] | null) ?? [];
    }
  }

  return (
    <AppShell
      userName={userName}
      userRole={userRole}
      userEmail={userEmail}
      supabaseReady={supabaseReady}
      geminiReady={geminiReady}
      demoPreview={demoPreview}
      initialNotifications={notifications}
    >
      {children}
    </AppShell>
  );
}

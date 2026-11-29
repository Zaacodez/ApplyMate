import { setRequestLocale } from 'next-intl/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { AuthPanel } from '@/features/auth/auth-panel';

export default async function ForgotPasswordPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AuthPanel initialMode="forgot" supabaseReady={isSupabaseConfigured()} />;
}

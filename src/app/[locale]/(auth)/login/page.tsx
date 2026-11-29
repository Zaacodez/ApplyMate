import { setRequestLocale } from 'next-intl/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { AuthPanel } from '@/features/auth/auth-panel';

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AuthPanel initialMode="login" supabaseReady={isSupabaseConfigured()} />;
}

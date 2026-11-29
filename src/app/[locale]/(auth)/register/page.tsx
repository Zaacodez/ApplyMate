import { setRequestLocale } from 'next-intl/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { AuthPanel } from '@/features/auth/auth-panel';

export default async function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AuthPanel initialMode="register" supabaseReady={isSupabaseConfigured()} />;
}
